import { expect, test, type Page } from "@playwright/test";
import dotenv from "dotenv";
import { resolve } from "node:path";

dotenv.config({ path: resolve(process.cwd(), "server/.env") });

import { prisma, disconnectPrisma } from "../../server/src/prisma";
import { hashPassword } from "../../server/src/utils/auth";

const password = "Password123!";
const runId = `${Date.now()}-${Math.floor(Math.random() * 1_000_000)}`;
const createdUserIds: number[] = [];

let users: {
  requester1: { id: number; email: string; name: string; role: "REQUESTER" };
  requester2: { id: number; email: string; name: string; role: "REQUESTER" };
  reviewer1: { id: number; email: string; name: string; role: "REVIEWER" };
  reviewer2: { id: number; email: string; name: string; role: "REVIEWER" };
};
let selfReviewRequestId: number;

test.beforeAll(async () => {
  const passwordHash = await hashPassword(password);
  const createUser = async (name: string, role: "REQUESTER" | "REVIEWER") => {
    const user = await prisma.user.create({
      data: {
        email: `${name.toLowerCase().replaceAll(" ", "-")}-${runId}@example.test`,
        name,
        role,
        passwordHash,
        isActive: true,
      },
    });
    createdUserIds.push(user.id);
    return user;
  };

  const requester1 = await createUser("Issue 6 Requester One", "REQUESTER");
  const requester2 = await createUser("Issue 6 Requester Two", "REQUESTER");
  const reviewer1 = await createUser("Issue 6 Reviewer One", "REVIEWER");
  const reviewer2 = await createUser("Issue 6 Reviewer Two", "REVIEWER");
  users = {
    requester1: {
      id: requester1.id,
      email: requester1.email,
      name: requester1.name,
      role: "REQUESTER",
    },
    requester2: {
      id: requester2.id,
      email: requester2.email,
      name: requester2.name,
      role: "REQUESTER",
    },
    reviewer1: {
      id: reviewer1.id,
      email: reviewer1.email,
      name: reviewer1.name,
      role: "REVIEWER",
    },
    reviewer2: {
      id: reviewer2.id,
      email: reviewer2.email,
      name: reviewer2.name,
      role: "REVIEWER",
    },
  };

  const selfReviewRequest = await prisma.purchaseRequest.create({
    data: {
      requestNumber: `PR-ISSUE6-${runId}-SELF`,
      title: "Issue 6 Self Review Boundary",
      description: "Request used to verify the self-review authorization boundary.",
      amount: "125.00",
      justification: "Integration test fixture.",
      status: "PENDING_REVIEW",
      requesterId: reviewer1.id,
      reviewerId: reviewer1.id,
      submittedAt: new Date(),
      history: {
        create: {
          actorId: reviewer1.id,
          action: "SUBMITTED",
          toStatus: "PENDING_REVIEW",
          reason: "Issue 6 test fixture",
        },
      },
    },
  });
  selfReviewRequestId = selfReviewRequest.id;
});

test.afterAll(async () => {
  try {
    if (createdUserIds.length > 0) {
      const requestIds = await prisma.purchaseRequest.findMany({
        where: {
          OR: [
            { requesterId: { in: createdUserIds } },
            { reviewerId: { in: createdUserIds } },
          ],
        },
        select: { id: true },
      });
      const requestIdList = requestIds.map(({ id }) => id);

      await prisma.requestHistory.deleteMany({
        where: {
          OR: [
            { actorId: { in: createdUserIds } },
            { requestId: { in: requestIdList } },
          ],
        },
      });
      await prisma.purchaseRequest.deleteMany({
        where: { id: { in: requestIdList } },
      });
      await prisma.user.deleteMany({
        where: { id: { in: createdUserIds } },
      });
    }
  } finally {
    await disconnectPrisma();
  }
});

async function signIn(
  page: Page,
  user: { email: string; name: string; role: "REQUESTER" | "REVIEWER" },
) {
  await page.goto("/login");
  await page.getByLabel("Email address").fill(user.email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign In" }).click();
  await expect(page.getByText(`${user.name} (${user.role})`, { exact: true })).toBeVisible();
}

async function signOut(page: Page) {
  await page.getByRole("button", { name: "Sign Out" }).click();
  await expect(page.getByRole("link", { name: "Sign In" })).toBeVisible();
}

async function createRequest(
  page: Page,
  title: string,
  reviewerId: number,
  submitImmediately: boolean,
) {
  await page.goto("/requests/new");
  await page.locator("#request-title").fill(title);
  await page.locator("#request-amount").fill("1500.00");
  await page.locator("#request-reviewer").selectOption(String(reviewerId));
  await page.locator("#request-description").fill("Issue 6 end-to-end integration test request.");
  await page.locator("#request-justification").fill("Verify the purchase approval workflow.");
  await page
    .getByRole("button", {
      name: submitImmediately ? "Submit for Review" : "Save as Draft",
    })
    .click();
  await expect(page.getByRole("heading", { name: title })).toBeVisible();
  return readRequestId(page);
}

function readRequestId(page: Page): number {
  const requestId = new URL(page.url()).pathname.match(/^\/requests\/(\d+)$/)?.[1];
  if (!requestId) {
    throw new Error(`Expected a request detail URL, received ${page.url()}`);
  }
  return Number(requestId);
}

async function openQueueRequest(page: Page, title: string) {
  await page.goto("/reviewer/queue");
  const row = page.getByRole("row").filter({ hasText: title });
  await expect(row).toBeVisible();
  await row.getByRole("link", { name: "Review Request" }).click();
  await expect(page.getByRole("heading", { name: title })).toBeVisible();
}

async function expectStatus(page: Page, status: string) {
  await expect(page.getByTestId(`status-badge-${status}`).first()).toBeVisible();
}

test("TEST-E2E-01: draft to return to resubmit to approval, with persisted history", async ({
  page,
}) => {
  const title = `Issue 6 Approval Journey ${runId}`;

  await signIn(page, users.requester1);
  const requestId = await createRequest(page, title, users.reviewer1.id, false);
  await expectStatus(page, "draft");
  await expect(page.getByTestId("action-badge-CREATED")).toBeVisible();
  await signOut(page);

  for (const reviewer of [users.reviewer1, users.reviewer2]) {
    await signIn(page, reviewer);
    await page.goto("/reviewer/queue");
    await expect(page.getByText(title)).toHaveCount(0);
    const directAccess = await page.request.get(`/api/requests/${requestId}`);
    expect(directAccess.status()).toBe(403);
    await page.goto(`/requests/${requestId}`);
    await expect(page.getByText(/access denied/i)).toBeVisible();
    await signOut(page);
  }

  await signIn(page, users.requester1);
  await page.goto(`/requests/${requestId}`);
  await expect(page.getByTestId("action-badge-CREATED")).toBeVisible();
  await page.getByRole("button", { name: "Submit for Review" }).click();
  await expectStatus(page, "pending_review");
  await expect(page.getByTestId("action-badge-CREATED")).toBeVisible();
  await expect(page.getByTestId("action-badge-SUBMITTED")).toBeVisible();
  await signOut(page);

  await signIn(page, users.reviewer1);
  await openQueueRequest(page, title);
  await expect(page.getByTestId("action-badge-SUBMITTED")).toBeVisible();
  await expect(page.getByTestId("action-badge-CREATED")).toHaveCount(0);
  await page.getByRole("button", { name: "Return", exact: true }).click();
  const returnDialog = page.getByRole("dialog");
  await returnDialog
    .getByLabel("Reason")
    .fill("Please attach the official quote before approval.");
  await returnDialog.getByRole("button", { name: "Confirm Return" }).click();
  await expectStatus(page, "returned");
  await expect(page.getByText("Please attach the official quote before approval.")).toBeVisible();
  await signOut(page);

  await signIn(page, users.requester1);
  await page.goto(`/requests/${requestId}`);
  await page.getByRole("link", { name: "Edit & Resubmit" }).click();
  await page.locator("#edit-notes").fill("Reviewed returned request; no field changes.");
  await page.getByRole("button", { name: "Save Changes" }).click();

  await page.getByRole("link", { name: "Edit & Resubmit" }).click();
  await page.locator("#edit-notes").fill("Confirmed no further changes in this save.");
  await page.getByRole("button", { name: "Save Changes" }).click();

  await page.getByRole("link", { name: "Edit & Resubmit" }).click();
  await page.locator("#edit-amount").fill("1450.00");
  await page.locator("#edit-notes").fill("Updated quote amount and attached the quote.");
  await page.getByRole("button", { name: "Save & Resubmit for Review" }).click();
  await expectStatus(page, "pending_review");
  await expect(page.getByTestId("action-badge-EDITED")).toHaveCount(3);
  await expect(page.getByTestId("action-badge-RESUBMITTED")).toBeVisible();
  await signOut(page);

  await signIn(page, users.reviewer1);
  await openQueueRequest(page, title);
  await expect(page.getByTestId("action-badge-CREATED")).toHaveCount(0);
  await expect(page.getByTestId("action-badge-EDITED")).toHaveCount(0);
  await expect(page.getByText(/Requester changes since return:/)).toBeVisible();
  await expect(page.getByText(/Reviewed returned request; no field changes\./)).toBeVisible();
  await expect(page.getByText(/Confirmed no further changes in this save\./)).toBeVisible();
  await expect(page.getByText(/Updated quote amount and attached the quote\./)).toBeVisible();
  await page.getByRole("button", { name: "Approve", exact: true }).click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Confirm Approval" })
    .click();
  await expectStatus(page, "approved");
  await expect(page.getByTestId("action-badge-SUBMITTED")).toBeVisible();
  await expect(page.getByTestId("action-badge-RETURNED")).toBeVisible();
  await expect(page.getByTestId("action-badge-RESUBMITTED")).toBeVisible();
  await expect(page.getByTestId("action-badge-APPROVED")).toBeVisible();

  const persistedRequest = await prisma.purchaseRequest.findUnique({
    where: { id: requestId },
    include: { history: { orderBy: { createdAt: "asc" } } },
  });
  expect(persistedRequest?.status).toBe("APPROVED");
  expect(persistedRequest?.amount.toString()).toBe("1450");
  expect(persistedRequest?.history.map(({ action }) => action)).toEqual([
    "CREATED",
    "SUBMITTED",
    "RETURNED",
    "EDITED",
    "EDITED",
    "EDITED",
    "RESUBMITTED",
    "APPROVED",
  ]);
});

test("TEST-E2E-02: rejection requires a reason and remains terminal", async ({ page }) => {
  const title = `Issue 6 Rejection Journey ${runId}`;

  await signIn(page, users.requester1);
  const requestId = await createRequest(page, title, users.reviewer1.id, true);
  await page.goto(`/requests/${requestId}`);
  await expect(page.getByTestId("action-badge-CREATED")).toBeVisible();
  await expect(page.getByTestId("action-badge-SUBMITTED")).toBeVisible();
  await signOut(page);

  await signIn(page, users.reviewer1);
  await openQueueRequest(page, title);
  await expect(page.getByTestId("action-badge-CREATED")).toHaveCount(0);
  await expect(page.getByTestId("action-badge-SUBMITTED")).toBeVisible();
  await page.getByRole("button", { name: "Reject", exact: true }).click();
  const rejectDialog = page.getByRole("dialog");
  const confirmRejection = rejectDialog.getByRole("button", { name: "Confirm Rejection" });
  await expect(confirmRejection).toBeDisabled();
  await rejectDialog.getByLabel("Reason").fill("   ");
  await expect(confirmRejection).toBeDisabled();
  await rejectDialog.getByLabel("Reason").fill("Budget is unavailable this fiscal year.");
  await confirmRejection.click();
  await expectStatus(page, "rejected");
  await expect(page.getByText("Budget is unavailable this fiscal year.")).toBeVisible();

  const secondDecision = await page.context().request.post(
    new URL(`/api/requests/${requestId}/review`, page.url()).toString(),
    { data: { decision: "APPROVE" } },
  );
  expect(secondDecision.status()).toBe(409);
  expect((await secondDecision.json()).code).toBe("INVALID_STATE_TRANSITION");
  await signOut(page);

  await signIn(page, users.requester1);
  await page.goto(`/requests/${requestId}`);
  await expectStatus(page, "rejected");
  await expect(page.getByRole("link", { name: "Edit & Resubmit" })).toHaveCount(0);
  await page.goto(`/requests/${requestId}/edit`);
  await expect(page.getByRole("heading", { name: "Editing Not Allowed" })).toBeVisible();
});

test("TEST-E2E-03: direct routes, ownership, assignment, and self-review are blocked", async ({
  page,
}) => {
  await page.goto("/requester/dashboard");
  await expect(page).toHaveURL(/\/login$/);

  await signIn(page, users.requester2);
  const title = `Issue 6 Authorization Boundary ${runId}`;
  const requestId = await createRequest(page, title, users.reviewer2.id, true);
  await signOut(page);

  await signIn(page, users.requester1);
  await page.goto(`/requests/${requestId}`);
  await expect(page.getByRole("alert")).toContainText("Access denied");
  await signOut(page);

  await signIn(page, users.reviewer1);
  await page.goto(`/requests/${requestId}`);
  await expect(page.getByRole("alert")).toContainText("Access denied");

  const deniedReview = await page.context().request.post(
    new URL(`/api/requests/${requestId}/review`, page.url()).toString(),
    { data: { decision: "APPROVE" } },
  );
  expect(deniedReview.status()).toBe(403);
  expect((await deniedReview.json()).code).toBe("ACCESS_DENIED");

  await page.goto(`/requests/${selfReviewRequestId}`);
  await expectStatus(page, "pending_review");
  await page.getByRole("button", { name: "Approve", exact: true }).click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Confirm Approval" })
    .click();
  await expect(page.getByRole("alert")).toContainText("Cannot review or approve your own");
  await expectStatus(page, "pending_review");
});

test("TEST-E2E-04: multi-criteria filter and search across requester and reviewer roles", async ({
  page,
}) => {
  const titleA = `Filter Alpha Keyboard ${runId}`;
  const titleB = `Filter Beta Monitor ${runId}`;
  const titleC = `Filter Gamma Secret ${runId}`;

  // 1. Setup requests for Requester 1 and Requester 2
  await signIn(page, users.requester1);
  // Create Request A as DRAFT
  await createRequest(page, titleA, users.reviewer1.id, false);
  // Create Request B as PENDING_REVIEW
  await createRequest(page, titleB, users.reviewer1.id, true);
  await signOut(page);

  // Requester 2 creates Request C as PENDING_REVIEW assigned to Reviewer 2
  await signIn(page, users.requester2);
  await createRequest(page, titleC, users.reviewer2.id, true);
  await signOut(page);

  // 2. Requester Dashboard Filtering Journey
  await signIn(page, users.requester1);
  await page.goto("/requester/dashboard");

  // Initial dashboard view contains both of requester1's requests
  await expect(page.getByRole("row").filter({ hasText: titleA })).toBeVisible();
  await expect(page.getByRole("row").filter({ hasText: titleB })).toBeVisible();
  // requester2's request must not be visible
  await expect(page.getByRole("row").filter({ hasText: titleC })).toHaveCount(0);

  // Filter by status: DRAFT
  await page.locator("#filter-status").selectOption("DRAFT");
  await page.locator("#filter-submit-btn").click();
  await expect(page.getByRole("row").filter({ hasText: titleA })).toBeVisible();
  await expect(page.getByRole("row").filter({ hasText: titleB })).toHaveCount(0);

  // Filter by keyword search: "Monitor"
  await page.locator("#filter-status").selectOption("");
  await page.locator("#filter-search").fill("Monitor");
  await page.locator("#filter-submit-btn").click();
  await expect(page.getByRole("row").filter({ hasText: titleB })).toBeVisible();
  await expect(page.getByRole("row").filter({ hasText: titleA })).toHaveCount(0);

  // Combined filter: status PENDING_REVIEW + keyword "Monitor"
  await page.locator("#filter-status").selectOption("PENDING_REVIEW");
  await page.locator("#filter-search").fill("Monitor");
  await page.locator("#filter-submit-btn").click();
  await expect(page.getByRole("row").filter({ hasText: titleB })).toBeVisible();
  await expect(page.getByRole("row").filter({ hasText: titleA })).toHaveCount(0);

  // Filter yielding no matching results
  await page.locator("#filter-search").fill("NonExistentXYZ999");
  await page.locator("#filter-submit-btn").click();
  await expect(page.getByText("No matching purchase requests")).toBeVisible();
  await expect(page.getByRole("row").filter({ hasText: titleA })).toHaveCount(0);
  await expect(page.getByRole("row").filter({ hasText: titleB })).toHaveCount(0);

  // Security check: attempt keyword search for Requester 2's request ("Secret")
  await page.locator("#filter-status").selectOption("");
  await page.locator("#filter-search").fill("Secret");
  await page.locator("#filter-submit-btn").click();
  await expect(page.getByText("No matching purchase requests")).toBeVisible();
  await expect(page.getByRole("row").filter({ hasText: titleC })).toHaveCount(0);

  // Clear filters and verify full authorized list returns
  await page.locator("#filter-clear-btn").click();
  await expect(page.getByRole("row").filter({ hasText: titleA })).toBeVisible();
  await expect(page.getByRole("row").filter({ hasText: titleB })).toBeVisible();
  await signOut(page);

  // 3. Reviewer Queue Filtering Journey
  await signIn(page, users.reviewer1);
  await page.goto("/reviewer/queue");

  // Reviewer 1 should see titleB (assigned to reviewer1), but NOT titleC (assigned to reviewer2)
  await expect(page.getByRole("row").filter({ hasText: titleB })).toBeVisible();
  await expect(page.getByRole("row").filter({ hasText: titleC })).toHaveCount(0);

  // Filter by keyword: "Monitor"
  await page.locator("#reviewer-filter-search").fill("Monitor");
  await page.locator("#reviewer-filter-submit-btn").click();
  await expect(page.getByRole("row").filter({ hasText: titleB })).toBeVisible();

  // Filter yielding no matches
  await page.locator("#reviewer-filter-search").fill("NonExistentXYZ999");
  await page.locator("#reviewer-filter-submit-btn").click();
  await expect(page.getByText("No matching purchase requests")).toBeVisible();

  // Security check: Reviewer 1 searches for titleC assigned to Reviewer 2
  await page.locator("#reviewer-filter-search").fill("Secret");
  await page.locator("#reviewer-filter-submit-btn").click();
  await expect(page.getByText("No matching purchase requests")).toBeVisible();
  await expect(page.getByRole("row").filter({ hasText: titleC })).toHaveCount(0);

  // Clear filters and verify full authorized queue returns
  await page.locator("#reviewer-filter-clear-btn").click();
  await expect(page.getByRole("row").filter({ hasText: titleB })).toBeVisible();

  // 4. Reviewer Reports filtering updates both the request list and summary metrics
  await page.goto("/reports");
  await expect(page.getByRole("heading", { name: "Purchase Request Reports" })).toBeVisible();
  // Drafts are private to the Requester: no DRAFT filter option or status card for Reviewers.
  await expect(page.locator("#report-status option[value='DRAFT']")).toHaveCount(0);
  await expect(page.getByTestId("report-status-DRAFT")).toHaveCount(0);
  await expect(page.getByTestId("report-status-WITHDRAWN")).toBeVisible();
  // Unfiltered report table lists the assigned pending request but not the assigned draft.
  await expect(page.getByRole("row").filter({ hasText: titleB })).toBeVisible();
  await expect(page.getByRole("row").filter({ hasText: titleA })).toHaveCount(0);

  // Backend: an explicit DRAFT report filter returns nothing, with zero counts and "0.00" amounts.
  const draftSummary = await page.request.get("/api/reports/summary?status=DRAFT");
  expect(draftSummary.status()).toBe(200);
  const draftSummaryBody = await draftSummary.json();
  expect(draftSummaryBody.totalCount).toBe(0);
  expect(draftSummaryBody.totalAmount).toBe("0.00");
  expect(draftSummaryBody.statusCounts.DRAFT).toBe(0);
  expect(draftSummaryBody.statusAmounts.DRAFT).toBe("0.00");
  const draftRows = await page.request.get("/api/reports/requests?status=DRAFT");
  expect((await draftRows.json()).requests).toEqual([]);
  const allRows = await (await page.request.get("/api/reports/requests")).json();
  expect(allRows.requests.some((r: { status: string }) => r.status === "DRAFT")).toBe(false);

  // Filtering by an allowed status and today's date still updates table and summary.
  await page.locator("#report-status").selectOption("PENDING_REVIEW");
  const reportDate = new Date().toISOString().slice(0, 10);
  await page.locator("#report-start-date").fill(reportDate);
  await page.locator("#report-end-date").fill(reportDate);
  await page.locator("#report-filter-submit").click();
  await expect(page.getByRole("row").filter({ hasText: titleB })).toBeVisible();
  await expect(page.getByRole("row").filter({ hasText: titleA })).toHaveCount(0);
  await expect(page.getByTestId("report-status-PENDING_REVIEW")).not.toHaveText("0");
  await expect(page.getByTestId("report-status-APPROVED")).toHaveText("0");

  await page.locator("#report-start-date").fill("2099-01-01");
  await page.locator("#report-end-date").fill("2099-01-31");
  await page.locator("#report-filter-submit").click();
  await expect(page.getByText("No matching purchase requests")).toBeVisible();
  await expect(page.getByTestId("report-total-count")).toHaveText("0");
  await expect(page.getByTestId("report-total-amount")).toHaveText("$0.00");

  await page.locator("#report-filter-clear").click();
  await expect(page.getByRole("row").filter({ hasText: titleB })).toBeVisible();
  await expect(page.getByRole("row").filter({ hasText: titleA })).toHaveCount(0);
  await signOut(page);
});

async function expectNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(
    overflow.scrollWidth,
    `page overflows horizontally (${overflow.scrollWidth}px > ${overflow.clientWidth}px)`,
  ).toBeLessThanOrEqual(overflow.clientWidth);
}

async function openTabletMenu(page: Page) {
  const toggler = page.getByTestId("navbar-toggler");
  if ((await toggler.getAttribute("aria-expanded")) !== "true") {
    await toggler.click();
  }
  await expect(page.getByTestId("navbar-collapse")).toBeVisible();
}

async function tabletSignIn(
  page: Page,
  user: { email: string; name: string; role: "REQUESTER" | "REVIEWER" },
) {
  await page.goto("/login");
  await page.getByLabel("Email address").fill(user.email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign In" }).click();
  await expect(page).not.toHaveURL(/\/login$/);
  await openTabletMenu(page);
  await expect(page.getByText(`${user.name} (${user.role})`, { exact: true })).toBeVisible();
}

async function tabletSignOut(page: Page) {
  await openTabletMenu(page);
  await page.getByRole("button", { name: "Sign Out" }).click();
  await expect(page).toHaveURL(/\/login$/);
  await openTabletMenu(page);
  await expect(page.getByRole("link", { name: "Sign In" })).toBeVisible();
}

test.describe("TEST-E2E-05: cross-viewport responsive design verification", () => {
  test.describe("desktop 1280x720", () => {
    test.use({ viewport: { width: 1280, height: 720 } });

    test("TEST-E2E-05: desktop renders expanded navigation and tables without overflow", async ({
      page,
    }) => {
      await page.goto("/login");
      await expect(page.getByTestId("navbar-toggler")).toBeHidden();
      await expect(page.getByRole("link", { name: "Sign In" })).toBeVisible();
      await expectNoHorizontalOverflow(page);

      await signIn(page, users.requester1);
      const title = `Responsive Desktop Request ${runId}`;
      await createRequest(page, title, users.reviewer1.id, true);
      await expectNoHorizontalOverflow(page);

      await page.goto("/requester/dashboard");
      const desktopNav = page.getByTestId("navbar-collapse");
      await expect(desktopNav.getByRole("link", { name: "My Requests", exact: true })).toBeVisible();
      await expect(desktopNav.getByRole("link", { name: "New Request", exact: true })).toBeVisible();
      const row = page.getByRole("row").filter({ hasText: title });
      await expect(row).toBeVisible();
      for (const header of ["Request #", "Title", "Amount", "Reviewer", "Status", "Created Date", "Actions"]) {
        await expect(page.getByRole("columnheader", { name: header, exact: true })).toBeVisible();
      }
      await expectNoHorizontalOverflow(page);
      await signOut(page);

      await signIn(page, users.reviewer1);
      await page.goto("/reviewer/queue");
      await expect(page.getByRole("row").filter({ hasText: title })).toBeVisible();
      await expectNoHorizontalOverflow(page);
      await page.goto("/reports");
      await expect(page.getByRole("heading", { name: "Purchase Request Reports" })).toBeVisible();
      await expect(page.getByTestId("report-total-count")).toBeVisible();
      await expectNoHorizontalOverflow(page);
      await signOut(page);
    });
  });

  test.describe("tablet 768x1024", () => {
    test.use({ viewport: { width: 768, height: 1024 }, hasTouch: true });

    test("TEST-E2E-05: tablet collapses navigation and supports the request workflow", async ({
      page,
    }) => {
      await page.goto("/login");
      const toggler = page.getByTestId("navbar-toggler");
      await expect(toggler).toBeVisible();
      await expect(page.getByTestId("navbar-collapse")).toBeHidden();
      await expectNoHorizontalOverflow(page);

      await tabletSignIn(page, users.requester1);

      // Navigate through the hamburger menu with touch taps.
      await page.getByRole("link", { name: "New Request" }).tap();
      await expect(page.getByRole("heading", { name: "Create Purchase Request" })).toBeVisible();
      await expect(page.getByTestId("navbar-collapse")).toBeHidden();
      await expectNoHorizontalOverflow(page);

      const title = `Responsive Tablet Request ${runId}`;
      await page.locator("#request-title").tap();
      await page.locator("#request-title").fill(title);
      await page.locator("#request-amount").fill("820.50");
      await page.locator("#request-reviewer").selectOption(String(users.reviewer1.id));
      await page.locator("#request-description").fill("Tablet viewport purchase request.");
      await page.locator("#request-justification").fill("Verify touch accessibility on tablets.");
      const submit = page.getByRole("button", { name: "Submit for Review" });
      await expect(submit).toBeInViewport();
      await submit.tap();
      await expect(page.getByRole("heading", { name: title })).toBeVisible();
      await expectStatus(page, "pending_review");
      await expectNoHorizontalOverflow(page);

      await openTabletMenu(page);
      await page.getByRole("link", { name: "My Requests" }).tap();
      await expect(page.getByRole("row").filter({ hasText: title })).toBeVisible();
      // Wide tables scroll inside their responsive wrapper instead of the page.
      await expect(page.locator(".table-responsive").first()).toBeVisible();
      await expectNoHorizontalOverflow(page);
      await tabletSignOut(page);

      await tabletSignIn(page, users.reviewer1);
      await page.getByRole("link", { name: "Review Queue" }).tap();
      const queueRow = page.getByRole("row").filter({ hasText: title });
      await expect(queueRow).toBeVisible();
      await expectNoHorizontalOverflow(page);
      await queueRow.getByRole("link", { name: "Review Request" }).tap();
      await page.getByRole("button", { name: "Approve", exact: true }).tap();
      await page.getByRole("dialog").getByRole("button", { name: "Confirm Approval" }).tap();
      await expectStatus(page, "approved");
      await expectNoHorizontalOverflow(page);

      await openTabletMenu(page);
      await page.getByRole("link", { name: "Reports" }).tap();
      await expect(page.getByRole("heading", { name: "Purchase Request Reports" })).toBeVisible();
      await expectNoHorizontalOverflow(page);
      await tabletSignOut(page);
    });
  });
});

test("TEST-E2E-06: pending request edit, reviewer visibility, withdrawal, and terminal protection", async ({
  page,
}) => {
  const title = `Issue 66 Pending Edit & Withdraw Journey ${runId}`;

  // 1. Requester signs in and submits a new request
  await signIn(page, users.requester1);
  const requestId = await createRequest(page, title, users.reviewer1.id, true);
  await expectStatus(page, "pending_review");
  await expect(page.getByTestId("action-badge-SUBMITTED")).toBeVisible();

  // 2. Requester edits the pending request
  await page.getByRole("link", { name: "Edit Request" }).click();
  await expect(page.getByRole("heading", { name: "Edit Pending Request" })).toBeVisible();
  await page.locator("#edit-amount").fill("1750.00");
  await page.locator("#edit-notes").fill("Adjusted pricing following vendor discount update.");
  await page.getByRole("button", { name: "Save Changes" }).click();

  // Confirm navigated back to request detail, status remains pending_review
  await expect(page.getByRole("heading", { name: title })).toBeVisible();
  await expectStatus(page, "pending_review");
  await expect(page.getByText("$1750.00")).toBeVisible();
  await expect(page.getByTestId("action-badge-EDITED")).toBeVisible();
  await expect(page.getByText("Adjusted pricing following vendor discount update.")).toBeVisible();
  await signOut(page);

  // 3. Assigned Reviewer signs in: sees updated details and EDITED history
  await signIn(page, users.reviewer1);
  await openQueueRequest(page, title);
  await expectStatus(page, "pending_review");
  await expect(page.getByText("$1750.00")).toBeVisible();
  await expect(page.getByTestId("action-badge-EDITED")).toBeVisible();
  await expect(page.getByText("Adjusted pricing following vendor discount update.")).toBeVisible();
  await signOut(page);

  // 4. Unassigned Reviewer is blocked
  await signIn(page, users.reviewer2);
  const directAccess = await page.request.get(`/api/requests/${requestId}`);
  expect(directAccess.status()).toBe(403);
  await page.goto(`/requests/${requestId}`);
  await expect(page.getByRole("alert")).toContainText("Access denied");
  await signOut(page);

  // 5. Requester withdraws the request
  await signIn(page, users.requester1);
  await page.goto(`/requests/${requestId}`);
  page.on("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Withdraw Request" }).click();
  await expectStatus(page, "withdrawn");
  await expect(page.getByTestId("action-badge-WITHDRAWN")).toBeVisible();
  await expect(page.getByRole("button", { name: "Withdraw Request" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Edit Request" })).toHaveCount(0);

  // Confirm requester cannot edit withdrawn request via URL
  await page.goto(`/requests/${requestId}/edit`);
  await expect(page.getByRole("heading", { name: "Editing Not Allowed" })).toBeVisible();
  await signOut(page);

  // 6. Assigned Reviewer confirms withdrawn request is not actionable
  await signIn(page, users.reviewer1);
  await page.goto(`/requests/${requestId}`);
  await expectStatus(page, "withdrawn");
  await expect(page.getByRole("button", { name: "Approve" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Reject" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Return" })).toHaveCount(0);

  const blockedReview = await page.context().request.post(
    new URL(`/api/requests/${requestId}/review`, page.url()).toString(),
    { data: { decision: "APPROVE" } },
  );
  expect(blockedReview.status()).toBe(409);
  expect((await blockedReview.json()).code).toBe("INVALID_STATE_TRANSITION");
  await signOut(page);

  // 7. Verify unaffected workflows: another pending request can still be approved
  const unaffectedTitle = `Issue 66 Unaffected Workflow ${runId}`;
  await signIn(page, users.requester1);
  await createRequest(page, unaffectedTitle, users.reviewer1.id, true);
  await signOut(page);

  await signIn(page, users.reviewer1);
  await openQueueRequest(page, unaffectedTitle);
  await page.getByRole("button", { name: "Approve", exact: true }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Confirm Approval" }).click();
  await expectStatus(page, "approved");
  await signOut(page);
});
