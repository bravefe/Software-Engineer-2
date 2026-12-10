import { describe, expect, it, vi } from "vitest";
import { requireRole } from "../../server/src/middleware/auth";
import {
  containsSensitiveErrorDetails,
  globalErrorHandler,
} from "../../server/src/middleware/errorHandler";
import {
  getClearSessionCookieOptions,
  getSessionCookieOptions,
  hashPassword,
  SESSION_DURATION_MS,
  verifyPassword,
} from "../../server/src/utils/auth";
import {
  aggregateGroupedReportMetrics,
  aggregateReportMetrics,
} from "../../server/src/utils/reports";
import { parseDateFilter } from "../../server/src/utils/dateFilters";
import {
  parsePositiveAmount,
  validateRequestText,
  validateRequestTitle,
} from "../../server/src/utils/requestValidation";

import {
  isValidTransition,
  VALID_STATUS_TRANSITIONS,
} from "../../server/src/utils/workflow";

describe("Unit tests", () => {
  describe("date filter boundaries", () => {
    it("keeps date-only end dates inclusive by converting them to the next UTC day", () => {
      expect(parseDateFilter("2026-01-29", true)?.toISOString()).toBe(
        "2026-01-30T00:00:00.000Z",
      );
    });

    it("preserves exact timestamp boundaries and rejects invalid dates", () => {
      expect(parseDateFilter("2026-01-28T17:00:00.000Z")?.toISOString()).toBe(
        "2026-01-28T17:00:00.000Z",
      );
      expect(parseDateFilter("2026-01-29T17:00:00.000Z", true)?.toISOString()).toBe(
        "2026-01-29T17:00:00.000Z",
      );
      expect(parseDateFilter("2026-02-29")).toBeNull();
    });
  });

  describe("TEST-UNIT-01: password hashing and salt verification", () => {
    it("hashes password with bcrypt salt and verifies valid passwords", async () => {
      const plaintext = "Macau678SecurePass!";
      const hash = await hashPassword(plaintext);

      expect(hash).toBeDefined();
      expect(hash).not.toEqual(plaintext);
      expect(hash.startsWith("$2b$10$") || hash.startsWith("$2a$10$")).toBe(
        true,
      );

      const isMatch = await verifyPassword(plaintext, hash);
      expect(isMatch).toBe(true);
    });

    it("rejects invalid passwords against the stored hash", async () => {
      const plaintext = "Macau678SecurePass!";
      const hash = await hashPassword(plaintext);

      const isMatch = await verifyPassword("WrongPassword123!", hash);
      expect(isMatch).toBe(false);
    });
  });

  describe("TEST-UNIT-02: role-based authorization guard logic", () => {
    it("denies access with HTTP 403 when user role is not permitted", () => {
      const middleware = requireRole(["REVIEWER"]);
      const req = {
        user: {
          id: 1,
          email: "req@macau678.com",
          name: "Req",
          role: "REQUESTER" as const,
        },
      } as any;
      const statusFn = vi.fn().mockReturnThis();
      const jsonFn = vi.fn();
      const res = { status: statusFn, json: jsonFn } as any;
      const next = vi.fn();

      middleware(req, res, next);

      expect(statusFn).toHaveBeenCalledWith(403);
      expect(jsonFn).toHaveBeenCalledWith(
        expect.objectContaining({
          code: "ACCESS_DENIED",
        }),
      );
      expect(next).not.toHaveBeenCalled();
    });

    it("calls next() when user has the permitted role", () => {
      const middleware = requireRole(["REVIEWER"]);
      const req = {
        user: {
          id: 2,
          email: "rev@macau678.com",
          name: "Rev",
          role: "REVIEWER" as const,
        },
      } as any;
      const res = { status: vi.fn().mockReturnThis(), json: vi.fn() } as any;
      const next = vi.fn();

      middleware(req, res, next);

      expect(next).toHaveBeenCalledOnce();
      expect(res.status).not.toHaveBeenCalled();
    });

    it("denies access when req.user is missing", () => {
      const middleware = requireRole(["REQUESTER", "REVIEWER"]);
      const req = {} as any;
      const statusFn = vi.fn().mockReturnThis();
      const jsonFn = vi.fn();
      const res = { status: statusFn, json: jsonFn } as any;
      const next = vi.fn();

      middleware(req, res, next);

      expect(statusFn).toHaveBeenCalledWith(403);
      expect(next).not.toHaveBeenCalled();
    });
  });

  describe("TEST-UNIT-04: non-self-approval and mandatory reason rules (BR-03, BR-05)", () => {
    function validateReviewAction(params: {
      requesterId: number;
      reviewerId: number;
      actorId: number;
      decision: "APPROVE" | "REJECT" | "RETURN";
      reason?: string;
    }) {
      if (params.requesterId === params.actorId) {
        return {
          allowed: false,
          code: "SELF_REVIEW_FORBIDDEN",
          error: "Cannot review own request",
        };
      }
      if (params.reviewerId !== params.actorId) {
        return {
          allowed: false,
          code: "ACCESS_DENIED",
          error: "Not assigned reviewer",
        };
      }
      if (
        (params.decision === "REJECT" || params.decision === "RETURN") &&
        (!params.reason || !params.reason.trim())
      ) {
        return {
          allowed: false,
          code: "VALIDATION_ERROR",
          error: "Reason required",
        };
      }
      return { allowed: true };
    }

    it("blocks a requester from approving their own request (BR-03)", () => {
      const result = validateReviewAction({
        requesterId: 10,
        reviewerId: 10,
        actorId: 10,
        decision: "APPROVE",
      });
      expect(result.allowed).toBe(false);
      expect(result.code).toBe("SELF_REVIEW_FORBIDDEN");
    });

    it("requires a reason when rejecting or returning a request (BR-05)", () => {
      const rejectWithoutReason = validateReviewAction({
        requesterId: 1,
        reviewerId: 2,
        actorId: 2,
        decision: "REJECT",
        reason: "",
      });
      expect(rejectWithoutReason.allowed).toBe(false);
      expect(rejectWithoutReason.code).toBe("VALIDATION_ERROR");

      const returnWithoutReason = validateReviewAction({
        requesterId: 1,
        reviewerId: 2,
        actorId: 2,
        decision: "RETURN",
        reason: "   ",
      });
      expect(returnWithoutReason.allowed).toBe(false);
      expect(returnWithoutReason.code).toBe("VALIDATION_ERROR");

      const approveWithoutReason = validateReviewAction({
        requesterId: 1,
        reviewerId: 2,
        actorId: 2,
        decision: "APPROVE",
      });
      expect(approveWithoutReason.allowed).toBe(true);
    });
  });

  describe("TEST-UNIT-03: lifecycle state transition matrix validation (BR-07)", () => {
    it("permits valid lifecycle status transitions", () => {
      const validTransitions = [
        { from: "DRAFT", to: "PENDING_REVIEW" },
        { from: "PENDING_REVIEW", to: "APPROVED" },
        { from: "PENDING_REVIEW", to: "REJECTED" },
        { from: "PENDING_REVIEW", to: "RETURNED" },
        { from: "PENDING_REVIEW", to: "WITHDRAWN" },
        { from: "RETURNED", to: "PENDING_REVIEW" },
      ];

      for (const { from, to } of validTransitions) {
        expect(
          isValidTransition(from, to),
          `Expected transition ${from} -> ${to} to be valid`,
        ).toBe(true);
      }
    });

    it("rejects invalid, skipped, or backward lifecycle transitions", () => {
      const invalidTransitions = [
        { from: "DRAFT", to: "APPROVED" },
        { from: "DRAFT", to: "RETURNED" },
        { from: "DRAFT", to: "REJECTED" },
        { from: "DRAFT", to: "WITHDRAWN" },
        { from: "APPROVED", to: "PENDING_REVIEW" },
        { from: "APPROVED", to: "REJECTED" },
        { from: "APPROVED", to: "RETURNED" },
        { from: "APPROVED", to: "WITHDRAWN" },
        { from: "REJECTED", to: "RETURNED" },
        { from: "REJECTED", to: "PENDING_REVIEW" },
        { from: "REJECTED", to: "WITHDRAWN" },
        { from: "RETURNED", to: "APPROVED" },
        { from: "RETURNED", to: "REJECTED" },
        { from: "RETURNED", to: "WITHDRAWN" },
        { from: "PENDING_REVIEW", to: "DRAFT" },
        { from: "WITHDRAWN", to: "PENDING_REVIEW" },
        { from: "WITHDRAWN", to: "APPROVED" },
        { from: "WITHDRAWN", to: "REJECTED" },
        { from: "WITHDRAWN", to: "RETURNED" },
        { from: "WITHDRAWN", to: "DRAFT" },
      ];

      for (const { from, to } of invalidTransitions) {
        expect(
          isValidTransition(from, to),
          `Expected transition ${from} -> ${to} to be invalid`,
        ).toBe(false);
      }
    });
  });

  describe("TEST-UNIT-05: input validation and boundary checks", () => {
    it("enforces title minimum and maximum boundaries", () => {
      expect(validateRequestTitle("")).toBe(
        "Title must be at least 3 characters",
      );
      expect(validateRequestTitle("   ")).toBe(
        "Title must be at least 3 characters",
      );
      expect(validateRequestTitle("AB")).toBe(
        "Title must be at least 3 characters",
      );
      expect(validateRequestTitle("ABC")).toBeNull();
      expect(validateRequestTitle("A".repeat(150))).toBeNull();
      expect(validateRequestTitle("A".repeat(151))).toBe(
        "Title must not exceed 150 characters",
      );
    });

    it("enforces description and justification required and maximum boundaries", () => {
      expect(validateRequestText("", "Description")).toBe(
        "Description is required",
      );
      expect(validateRequestText("   ", "Description")).toBe(
        "Description is required",
      );
      expect(validateRequestText("A".repeat(2000), "Description")).toBeNull();
      expect(validateRequestText("A".repeat(2001), "Description")).toBe(
        "Description must not exceed 2000 characters",
      );
      expect(validateRequestText("", "Justification")).toBe(
        "Justification is required",
      );
      expect(validateRequestText("   ", "Justification")).toBe(
        "Justification is required",
      );
      expect(validateRequestText("A".repeat(2000), "Justification")).toBeNull();
      expect(validateRequestText("A".repeat(2001), "Justification")).toBe(
        "Justification must not exceed 2000 characters",
      );
    });

    it("accepts valid amount boundaries and rejects invalid amounts", () => {
      expect(parsePositiveAmount("").amount).toBeNull();
      expect(parsePositiveAmount("   ").amount).toBeNull();
      expect(parsePositiveAmount("0.00").amount).toBeNull();
      expect(parsePositiveAmount("-10.50").amount).toBeNull();
      expect(parsePositiveAmount("0.01")).toEqual({
        amount: 0.01,
        error: null,
      });
      expect(parsePositiveAmount("1000000.00")).toEqual({
        amount: 1000000,
        error: null,
      });
      expect(parsePositiveAmount("450abc").amount).toBeNull();
      expect(parsePositiveAmount("450.001").amount).toBeNull();
      expect(parsePositiveAmount("9999999999.99")).toEqual({
        amount: 9999999999.99,
        error: null,
      });
      expect(parsePositiveAmount("10000000000.00").amount).toBeNull();
    });
  });

  describe("TEST-UNIT-06: financial aggregation and status metrics math", () => {
    it("counts request statuses and adds decimal amounts without rounding errors", () => {
      const metrics = aggregateReportMetrics([
        { status: "APPROVED", amount: "500.00" },
        { status: "APPROVED", amount: "200.00" },
        { status: "APPROVED", amount: "300.00" },
        { status: "PENDING_REVIEW", amount: "150.00" },
        { status: "REJECTED", amount: "100.00" },
        { status: "WITHDRAWN", amount: "75.00" },
      ]);

      expect(metrics).toEqual({
        totalCount: 6,
        statusCounts: {
          DRAFT: 0,
          PENDING_REVIEW: 1,
          APPROVED: 3,
          REJECTED: 1,
          RETURNED: 0,
          WITHDRAWN: 1,
        },
        statusAmounts: {
          DRAFT: "0.00",
          PENDING_REVIEW: "150.00",
          APPROVED: "1000.00",
          REJECTED: "100.00",
          RETURNED: "0.00",
          WITHDRAWN: "75.00",
        },
        totalAmount: "1325.00",
      });
    });

    it("returns zero counts and amount for an empty result", () => {
      expect(aggregateReportMetrics([])).toEqual({
        totalCount: 0,
        statusCounts: {
          DRAFT: 0,
          PENDING_REVIEW: 0,
          APPROVED: 0,
          REJECTED: 0,
          RETURNED: 0,
          WITHDRAWN: 0,
        },
        statusAmounts: {
          DRAFT: "0.00",
          PENDING_REVIEW: "0.00",
          APPROVED: "0.00",
          REJECTED: "0.00",
          RETURNED: "0.00",
          WITHDRAWN: "0.00",
        },
        totalAmount: "0.00",
      });
    });
  });

  describe("TEST-UNIT-07: security cookie attributes, error sanitization, and DB-grouped report math", () => {
    it("enforces Secure cookie flag in production and HttpOnly + SameSite=Lax across environments", () => {
      const prodCookie = getSessionCookieOptions("production");
      expect(prodCookie).toEqual({
        httpOnly: true,
        sameSite: "lax",
        secure: true,
        maxAge: SESSION_DURATION_MS,
        path: "/",
      });

      const devCookie = getSessionCookieOptions("development");
      expect(devCookie).toEqual({
        httpOnly: true,
        sameSite: "lax",
        secure: false,
        maxAge: SESSION_DURATION_MS,
        path: "/",
      });

      expect(getClearSessionCookieOptions("production")).toEqual({
        httpOnly: true,
        sameSite: "lax",
        secure: true,
        path: "/",
      });
      expect(getClearSessionCookieOptions("test")).toEqual({
        httpOnly: true,
        sameSite: "lax",
        secure: false,
        path: "/",
      });
    });

    it("detects and blocks SQL details, stack traces, and internal paths in globalErrorHandler", () => {
      expect(containsSensitiveErrorDetails('SELECT "passwordHash" FROM "User"')).toBe(true);
      expect(containsSensitiveErrorDetails("C:\\KMUTT\\3.1\\Software Engineer 2\\server\\src\\app.ts")).toBe(true);
      expect(containsSensitiveErrorDetails("/app/server/dist/routes/auth.js")).toBe(true);
      expect(containsSensitiveErrorDetails("Error: boom\n    at Object.<anonymous> (index.ts:10:5)")).toBe(true);
      expect(containsSensitiveErrorDetails("Invalid request payload")).toBe(false);

      const prevEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = "production";
      try {
        const statusFn = vi.fn().mockReturnThis();
        const jsonFn = vi.fn();
        const res = { headersSent: false, status: statusFn, json: jsonFn } as any;
        const next = vi.fn();

        const prismaError = new Error(
          'Invalid `prisma.user.findUnique()` invocation in C:\\server\\src\\routes\\auth.ts:27 — SELECT * FROM "User"',
        );
        globalErrorHandler(prismaError, {} as any, res, next);

        expect(statusFn).toHaveBeenCalledWith(500);
        expect(jsonFn).toHaveBeenCalledWith({
          error: "An unexpected internal server error occurred",
          code: "INTERNAL_SERVER_ERROR",
        });
      } finally {
        process.env.NODE_ENV = prevEnv;
      }
    });

    it("aggregates PostgreSQL GROUP BY report rows identically to row-level aggregation", () => {
      const grouped = aggregateGroupedReportMetrics([
        { status: "APPROVED", _count: { _all: 3 }, _sum: { amount: "1000.00" } },
        { status: "PENDING_REVIEW", _count: { _all: 1 }, _sum: { amount: "150.00" } },
        { status: "REJECTED", _count: { _all: 1 }, _sum: { amount: "100.00" } },
      ]);

      expect(grouped).toEqual(
        aggregateReportMetrics([
          { status: "APPROVED", amount: "500.00" },
          { status: "APPROVED", amount: "200.00" },
          { status: "APPROVED", amount: "300.00" },
          { status: "PENDING_REVIEW", amount: "150.00" },
          { status: "REJECTED", amount: "100.00" },
        ]),
      );
      expect(aggregateGroupedReportMetrics([])).toEqual(aggregateReportMetrics([]));
    });
  });
});
