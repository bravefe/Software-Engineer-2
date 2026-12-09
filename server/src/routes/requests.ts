import { Router } from "express";
import { requireAuth, requireRole } from "../middleware/auth";
import { prisma } from "../prisma";
import { parsePositiveAmount, validateRequestText, validateRequestTitle } from "../utils/requestValidation";
import { isValidTransition } from "../utils/workflow";

const router = Router();

// All request endpoints require authentication
router.use(requireAuth);

/**
 * Generate a unique request number in the format PR-YYYY-XXXXX
 */
async function generateUniqueRequestNumber(): Promise<string> {
  const year = new Date().getFullYear();
  const prefix = `PR-${year}-`;
  const latestNumeric = await prisma.purchaseRequest.findFirst({
    where: {
      requestNumber: {
        gte: `${prefix}00000`,
        lte: `${prefix}99999`,
      },
    },
    orderBy: { requestNumber: "desc" },
    select: { requestNumber: true },
  });

  let counter = 1;
  if (latestNumeric) {
    const parsed = Number.parseInt(latestNumeric.requestNumber.slice(prefix.length), 10);
    if (!Number.isNaN(parsed) && parsed >= 1) {
      counter = parsed + 1;
    }
  }

  let requestNumber = `${prefix}${String(counter).padStart(5, "0")}`;
  let existing = await prisma.purchaseRequest.findUnique({
    where: { requestNumber },
    select: { id: true },
  });

  while (existing) {
    counter += 1;
    requestNumber = `${prefix}${String(counter).padStart(5, "0")}`;
    existing = await prisma.purchaseRequest.findUnique({
      where: { requestNumber },
      select: { id: true },
    });
  }

  return requestNumber;
}

// GET /api/requests - scoped to role and ownership, supports filtering (FEAT-10)
// Query parameters: status, startDate (ISO date), endDate (ISO date), search (keyword)
router.get("/", async (req, res): Promise<void> => {
  const currentUser = req.user!;
  const { status, startDate, endDate, search } = req.query as {
    status?: string;
    startDate?: string;
    endDate?: string;
    search?: string;
  };

  // Validate status filter if provided
  const validStatuses = ["DRAFT", "PENDING_REVIEW", "APPROVED", "REJECTED", "RETURNED", "WITHDRAWN"];
  if (status && !validStatuses.includes(status)) {
    res.status(400).json({
      error: `Invalid status filter. Valid values: ${validStatuses.join(", ")}`,
      code: "VALIDATION_ERROR",
    });
    return;
  }

  // Validate date filters if provided
  let parsedStartDate: Date | undefined;
  let parsedEndDate: Date | undefined;

  if (startDate) {
    parsedStartDate = new Date(startDate);
    if (Number.isNaN(parsedStartDate.getTime())) {
      res.status(400).json({
        error: "Invalid startDate format. Use ISO date format (YYYY-MM-DD).",
        code: "VALIDATION_ERROR",
      });
      return;
    }
    // Set to start of day UTC
    parsedStartDate.setUTCHours(0, 0, 0, 0);
  }

  if (endDate) {
    parsedEndDate = new Date(endDate);
    if (Number.isNaN(parsedEndDate.getTime())) {
      res.status(400).json({
        error: "Invalid endDate format. Use ISO date format (YYYY-MM-DD).",
        code: "VALIDATION_ERROR",
      });
      return;
    }
    // Set to end of day UTC
    parsedEndDate.setUTCHours(23, 59, 59, 999);
  }

  // Validate date range: startDate must not be after endDate
  if (parsedStartDate && parsedEndDate && parsedStartDate > parsedEndDate) {
    res.status(400).json({
      error: "startDate must not be after endDate.",
      code: "VALIDATION_ERROR",
    });
    return;
  }

  try {
    // Authorization scope: Requesters see own, Reviewers see assigned (never bypassed by filters)
    const ownershipClause =
      currentUser.role === "REQUESTER"
        ? { requesterId: currentUser.id }
        : { reviewerId: currentUser.id, status: { not: "DRAFT" as const } };

    // Drafts are private to their Requester; a Reviewer asking for DRAFT gets nothing.
    if (currentUser.role === "REVIEWER" && status === "DRAFT") {
      res.status(200).json({ requests: [] });
      return;
    }

    // Build dynamic filter predicates on top of mandatory authorization scope
    const whereClause: Record<string, unknown> = { ...ownershipClause };

    if (status) {
      // AND keeps the ownership clause (incl. Reviewer `status: { not: "DRAFT" }`) intact.
      whereClause.AND = [{ status }];
    }

    if (parsedStartDate || parsedEndDate) {
      const dateFilter: Record<string, Date> = {};
      if (parsedStartDate) dateFilter.gte = parsedStartDate;
      if (parsedEndDate) dateFilter.lte = parsedEndDate;
      whereClause.createdAt = dateFilter;
    }

    if (search && search.trim()) {
      const keyword = search.trim();
      whereClause.OR = [
        { title: { contains: keyword, mode: "insensitive" } },
        { requestNumber: { contains: keyword, mode: "insensitive" } },
      ];
    }

    const requests = await prisma.purchaseRequest.findMany({
      where: whereClause,
      include: {
        requester: { select: { id: true, name: true, email: true } },
        reviewer: { select: { id: true, name: true, email: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    res.status(200).json({ requests });
  } catch (error) {
    res.status(500).json({
      error: "Failed to fetch purchase requests",
      code: "INTERNAL_SERVER_ERROR",
    });
  }
});

// POST /api/requests - create purchase request (DRAFT or PENDING_REVIEW)
router.post("/", requireRole(["REQUESTER"]), async (req, res): Promise<void> => {
  const currentUser = req.user!;
  const { title, description, amount, justification, reviewerId, status } = req.body || {};

  const titleError = validateRequestTitle(title);
  if (titleError) {
    res.status(400).json({
      error: titleError,
      code: "VALIDATION_ERROR",
      fieldErrors: { title: titleError },
    });
    return;
  }

  const descriptionError = validateRequestText(description, "Description");
  if (descriptionError) {
    res.status(400).json({
      error: descriptionError,
      code: "VALIDATION_ERROR",
      fieldErrors: { description: descriptionError },
    });
    return;
  }

  const parsedAmountResult = parsePositiveAmount(amount);
  if (parsedAmountResult.amount === null) {
    res.status(400).json({
      error: parsedAmountResult.error,
      code: "VALIDATION_ERROR",
      fieldErrors: { amount: parsedAmountResult.error },
    });
    return;
  }
  const parsedAmount: number = parsedAmountResult.amount;

  const justificationError = validateRequestText(justification, "Justification");
  if (justificationError) {
    res.status(400).json({
      error: justificationError,
      code: "VALIDATION_ERROR",
      fieldErrors: { justification: justificationError },
    });
    return;
  }

  // Reviewer assignment validation
  const parsedReviewerId = Number.parseInt(reviewerId, 10);
  if (Number.isNaN(parsedReviewerId)) {
    res.status(400).json({
      error: "An authorized reviewer must be assigned",
      code: "VALIDATION_ERROR",
    });
    return;
  }

  const targetStatus = status === "DRAFT" ? "DRAFT" : "PENDING_REVIEW";

  try {
    const assignedReviewer = await prisma.user.findFirst({
      where: {
        id: parsedReviewerId,
        role: "REVIEWER",
        isActive: true,
      },
    });

    if (!assignedReviewer) {
      res.status(400).json({
        error: "Assigned reviewer does not exist or is not an active reviewer",
        code: "VALIDATION_ERROR",
      });
      return;
    }

    const requestNumber = await generateUniqueRequestNumber();

    const result = await prisma.$transaction(async (tx) => {
      const createdRequest = await tx.purchaseRequest.create({
        data: {
          requestNumber,
          title: title.trim(),
          description: description.trim(),
          amount: parsedAmount.toFixed(2),
          justification: justification.trim(),
          status: targetStatus,
          requesterId: currentUser.id,
          reviewerId: parsedReviewerId,
          submittedAt: targetStatus === "PENDING_REVIEW" ? new Date() : null,
        },
        include: {
          requester: { select: { id: true, name: true, email: true } },
          reviewer: { select: { id: true, name: true, email: true } },
        },
      });

      await tx.requestHistory.create({
        data: {
          requestId: createdRequest.id,
          actorId: currentUser.id,
          action: "CREATED",
          fromStatus: null,
          toStatus: targetStatus === "DRAFT" ? "DRAFT" : null,
          reason: targetStatus === "DRAFT" ? "Draft purchase request created" : "Purchase request created",
        },
      });

      if (targetStatus === "PENDING_REVIEW") {
        await tx.requestHistory.create({
          data: {
            requestId: createdRequest.id,
            actorId: currentUser.id,
            action: "SUBMITTED",
            fromStatus: null,
            toStatus: "PENDING_REVIEW",
            reason: "Purchase request submitted for review",
          },
        });
      }

      return createdRequest;
    });

    res.status(201).json({
      ...result,
      request: result,
    });
  } catch (error) {
    res.status(500).json({
      error: "Failed to create purchase request",
      code: "INTERNAL_SERVER_ERROR",
    });
  }
});

// GET /api/requests/:id - individual request ownership and access check
router.get("/:id", async (req, res): Promise<void> => {
  const requestId = Number.parseInt(String(req.params.id), 10);
  if (Number.isNaN(requestId)) {
    res.status(400).json({ error: "Invalid request ID", code: "VALIDATION_ERROR" });
    return;
  }

  const currentUser = req.user!;

  try {
    const request = await prisma.purchaseRequest.findUnique({
      where: { id: requestId },
      include: {
        requester: { select: { id: true, name: true, email: true } },
        reviewer: { select: { id: true, name: true, email: true } },
      },
    });

    if (!request) {
      res.status(404).json({ error: "Purchase request not found", code: "NOT_FOUND" });
      return;
    }

    // Drafts are private to their owner, even when assigned to this reviewer.
    if (currentUser.role === "REVIEWER" && request.status === "DRAFT") {
      res.status(403).json({
        error: "Access denied: draft requests are visible only to their requester",
        code: "ACCESS_DENIED",
      });
      return;
    }

    // Requester can only access own request (BR-09, AC-10)
    if (currentUser.role === "REQUESTER" && request.requesterId !== currentUser.id) {
      res.status(403).json({
        error: "Access denied: cannot view another user's request",
        code: "ACCESS_DENIED",
      });
      return;
    }

    // Reviewer can only access assigned request (BR-04, AC-09)
    if (currentUser.role === "REVIEWER" && request.reviewerId !== currentUser.id) {
      res.status(403).json({
        error: "Access denied: request is not assigned to you",
        code: "ACCESS_DENIED",
      });
      return;
    }

    res.status(200).json({ request });
  } catch (error) {
    res.status(500).json({
      error: "Failed to fetch purchase request",
      code: "INTERNAL_SERVER_ERROR",
    });
  }
});

// PATCH /api/requests/:id - edit an owned pending or returned request
router.patch("/:id", requireRole(["REQUESTER"]), async (req, res): Promise<void> => {
  const requestId = Number.parseInt(String(req.params.id), 10);
  if (Number.isNaN(requestId)) {
    res.status(400).json({ error: "Invalid request ID", code: "VALIDATION_ERROR" });
    return;
  }

  const currentUser = req.user!;

  try {
    const existing = await prisma.purchaseRequest.findUnique({
      where: { id: requestId },
    });

    if (!existing) {
      res.status(404).json({ error: "Purchase request not found", code: "NOT_FOUND" });
      return;
    }

    if (existing.requesterId !== currentUser.id) {
      res.status(403).json({
        error: "Access denied: you can only edit your own requests",
        code: "ACCESS_DENIED",
      });
      return;
    }

    // BR-06 / FR-05: owners can edit drafts, pending requests, and returned requests.
    if (existing.status !== "DRAFT" && existing.status !== "RETURNED" && existing.status !== "PENDING_REVIEW") {
      res.status(409).json({
        error: "Editing is permitted only when a request is DRAFT, PENDING_REVIEW, or RETURNED",
        code: "INVALID_STATE_TRANSITION",
      });
      return;
    }

    const { title, description, amount, justification, reviewerId } = req.body || {};
    const updateData: any = {};

    if (title !== undefined) {
      const titleError = validateRequestTitle(title);
      if (titleError) {
        res.status(400).json({
          error: titleError,
          code: "VALIDATION_ERROR",
          fieldErrors: { title: titleError },
        });
        return;
      }
      updateData.title = title.trim();
    }

    if (description !== undefined) {
      const descriptionError = validateRequestText(description, "Description");
      if (descriptionError) {
        res.status(400).json({
          error: descriptionError,
          code: "VALIDATION_ERROR",
          fieldErrors: { description: descriptionError },
        });
        return;
      }
      updateData.description = description.trim();
    }

    if (amount !== undefined) {
      const parsedAmountResult = parsePositiveAmount(amount);
      if (parsedAmountResult.amount === null) {
        res.status(400).json({
          error: parsedAmountResult.error,
          code: "VALIDATION_ERROR",
          fieldErrors: { amount: parsedAmountResult.error },
        });
        return;
      }
      updateData.amount = parsedAmountResult.amount.toFixed(2);
    }

    if (justification !== undefined) {
      const justificationError = validateRequestText(justification, "Justification");
      if (justificationError) {
        res.status(400).json({
          error: justificationError,
          code: "VALIDATION_ERROR",
          fieldErrors: { justification: justificationError },
        });
        return;
      }
      updateData.justification = justification.trim();
    }

    // Keep assignment stable while a Reviewer is actively reviewing the request.
    if (reviewerId !== undefined && existing.status !== "PENDING_REVIEW") {
      const parsedReviewerId = Number.parseInt(reviewerId, 10);
      const reviewer = await prisma.user.findFirst({
        where: { id: parsedReviewerId, role: "REVIEWER", isActive: true },
      });
      if (!reviewer) {
        res.status(400).json({
          error: "Assigned reviewer does not exist or is inactive",
          code: "VALIDATION_ERROR",
        });
        return;
      }
      updateData.reviewerId = parsedReviewerId;
    }

    if (Object.keys(updateData).length === 0) {
      res.status(400).json({
        error: "At least one request detail must be provided",
        code: "VALIDATION_ERROR",
      });
      return;
    }

    const editReason = req.body?.reason;
    if (editReason !== undefined && (typeof editReason !== "string" || editReason.trim().length > 2000)) {
      res.status(400).json({
        error: "Revision note must be a string of at most 2000 characters",
        code: "VALIDATION_ERROR",
      });
      return;
    }

    const updated = await prisma.$transaction(async (tx) => {
      const result = await tx.purchaseRequest.updateMany({
        where: { id: requestId, requesterId: currentUser.id, status: existing.status },
        data: updateData,
      });
      if (result.count !== 1) return null;

      await tx.requestHistory.create({
        data: {
          requestId: existing.id,
          actorId: currentUser.id,
          action: "EDITED",
          fromStatus: existing.status,
          toStatus: existing.status,
          reason: editReason?.trim() || "Request details updated by requester",
        },
      });

      return tx.purchaseRequest.findUnique({
        where: { id: requestId },
        include: {
          requester: { select: { id: true, name: true, email: true } },
          reviewer: { select: { id: true, name: true, email: true } },
        },
      });
    });

    if (!updated) {
      res.status(409).json({
        error: "Request status changed before the update could be saved",
        code: "INVALID_STATE_TRANSITION",
      });
      return;
    }

    res.status(200).json({ request: updated });
  } catch (error) {
    res.status(500).json({
      error: "Failed to update purchase request",
      code: "INTERNAL_SERVER_ERROR",
    });
  }
});

// POST /api/requests/:id/withdraw - withdraw an owned pending request
router.post("/:id/withdraw", requireRole(["REQUESTER"]), async (req, res): Promise<void> => {
  const requestId = Number.parseInt(String(req.params.id), 10);
  if (Number.isNaN(requestId)) {
    res.status(400).json({ error: "Invalid request ID", code: "VALIDATION_ERROR" });
    return;
  }

  const currentUser = req.user!;

  try {
    const existing = await prisma.purchaseRequest.findUnique({ where: { id: requestId } });
    if (!existing) {
      res.status(404).json({ error: "Purchase request not found", code: "NOT_FOUND" });
      return;
    }
    if (existing.requesterId !== currentUser.id) {
      res.status(403).json({
        error: "Access denied: you can only withdraw your own requests",
        code: "ACCESS_DENIED",
      });
      return;
    }
    if (existing.status !== "PENDING_REVIEW") {
      res.status(409).json({
        error: "Only requests in PENDING_REVIEW status can be withdrawn",
        code: "INVALID_STATE_TRANSITION",
      });
      return;
    }

    const withdrawn = await prisma.$transaction(async (tx) => {
      const result = await tx.purchaseRequest.updateMany({
        where: { id: requestId, requesterId: currentUser.id, status: "PENDING_REVIEW" },
        data: { status: "WITHDRAWN" },
      });
      if (result.count !== 1) return null;

      await tx.requestHistory.create({
        data: {
          requestId,
          actorId: currentUser.id,
          action: "WITHDRAWN",
          fromStatus: "PENDING_REVIEW",
          toStatus: "WITHDRAWN",
          reason: "Request withdrawn by requester",
        },
      });

      return tx.purchaseRequest.findUnique({
        where: { id: requestId },
        include: {
          requester: { select: { id: true, name: true, email: true } },
          reviewer: { select: { id: true, name: true, email: true } },
        },
      });
    });

    if (!withdrawn) {
      res.status(409).json({
        error: "Request is no longer pending review",
        code: "INVALID_STATE_TRANSITION",
      });
      return;
    }

    res.status(200).json({ request: withdrawn });
  } catch (error) {
    res.status(500).json({
      error: "Failed to withdraw purchase request",
      code: "INTERNAL_SERVER_ERROR",
    });
  }
});

// POST /api/requests/:id/submit - submit a DRAFT or resubmit a RETURNED request
router.post("/:id/submit", requireRole(["REQUESTER"]), async (req, res): Promise<void> => {
  const requestId = Number.parseInt(String(req.params.id), 10);
  if (Number.isNaN(requestId)) {
    res.status(400).json({ error: "Invalid request ID", code: "VALIDATION_ERROR" });
    return;
  }

  const currentUser = req.user!;

  try {
    const existing = await prisma.purchaseRequest.findUnique({
      where: { id: requestId },
    });

    if (!existing) {
      res.status(404).json({ error: "Purchase request not found", code: "NOT_FOUND" });
      return;
    }

    if (existing.requesterId !== currentUser.id) {
      res.status(403).json({
        error: "Access denied: you can only submit your own requests",
        code: "ACCESS_DENIED",
      });
      return;
    }

    if (existing.status !== "DRAFT" && existing.status !== "RETURNED") {
      res.status(409).json({
        error: `Cannot submit request from status ${existing.status}. Only DRAFT or RETURNED requests can be submitted.`,
        code: "INVALID_STATE_TRANSITION",
      });
      return;
    }

    const action = existing.status === "DRAFT" ? "SUBMITTED" : "RESUBMITTED";

    const updated = await prisma.$transaction(async (tx) => {
      const updatedRequest = await tx.purchaseRequest.update({
        where: { id: requestId },
        data: {
          status: "PENDING_REVIEW",
          submittedAt: new Date(),
        },
        include: {
          requester: { select: { id: true, name: true, email: true } },
          reviewer: { select: { id: true, name: true, email: true } },
        },
      });

      let historyReason = req.body?.reason?.trim();
      if (action === "RESUBMITTED") {
        const lastReturn = await tx.requestHistory.findFirst({
          where: { requestId: existing.id, action: "RETURNED" },
          orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        });
        const editsSinceReturn = await tx.requestHistory.findMany({
          where: {
            requestId: existing.id,
            actorId: currentUser.id,
            action: "EDITED",
            ...(lastReturn ? { createdAt: { gte: lastReturn.createdAt } } : {}),
          },
          orderBy: [{ createdAt: "asc" }, { id: "asc" }],
        });
        const editNotes = editsSinceReturn
          .map((entry) => entry.reason?.trim())
          .filter((reason): reason is string => Boolean(reason));

        // The edit form sends its final note with both PATCH and submit. Include
        // it only once, while retaining every earlier edit note in the summary.
        if (historyReason && historyReason !== editNotes[editNotes.length - 1]) {
          editNotes.push(historyReason);
        }
        if (editNotes.length > 0) {
          historyReason = `Requester changes since return: ${editNotes.join(" | ")}`.slice(0, 2000);
        }
      }

      await tx.requestHistory.create({
        data: {
          requestId: existing.id,
          actorId: currentUser.id,
          action,
          fromStatus: action === "SUBMITTED" ? null : existing.status,
          toStatus: "PENDING_REVIEW",
          reason: historyReason || (action === "RESUBMITTED" ? "Request resubmitted after modifications" : "Draft submitted for review"),
        },
      });

      return updatedRequest;
    });

    res.status(200).json({ request: updated });
  } catch (error) {
    res.status(500).json({
      error: "Failed to submit purchase request",
      code: "INTERNAL_SERVER_ERROR",
    });
  }
});

// POST /api/requests/:id/review - Reviewer review decision
router.post("/:id/review", requireRole(["REVIEWER"]), async (req, res): Promise<void> => {
  const requestId = Number.parseInt(String(req.params.id), 10);
  if (Number.isNaN(requestId)) {
    res.status(400).json({ error: "Invalid request ID", code: "VALIDATION_ERROR" });
    return;
  }

  const currentUser = req.user!;
  const { decision, reason } = req.body || {};

  if (!decision || !["APPROVE", "REJECT", "RETURN"].includes(decision)) {
    res.status(400).json({
      error: "Valid decision (APPROVE, REJECT, or RETURN) is required",
      code: "VALIDATION_ERROR",
    });
    return;
  }

  try {
    const request = await prisma.purchaseRequest.findUnique({
      where: { id: requestId },
    });

    if (!request) {
      res.status(404).json({ error: "Purchase request not found", code: "NOT_FOUND" });
      return;
    }

    // BR-03 / AC-08: A Requester cannot review or approve their own request
    if (request.requesterId === currentUser.id) {
      res.status(403).json({
        error: "Cannot review or approve your own purchase request",
        code: "SELF_REVIEW_FORBIDDEN",
      });
      return;
    }

    // BR-04 / AC-09: A Reviewer can only review requests assigned to them
    if (request.reviewerId !== currentUser.id) {
      res.status(403).json({
        error: "Reviewer cannot review requests assigned to another reviewer",
        code: "ACCESS_DENIED",
      });
      return;
    }

    // BR-07: Review decision can only be made on requests pending review
    if (request.status !== "PENDING_REVIEW") {
      res.status(409).json({
        error: `Review decisions can only be made on requests in PENDING_REVIEW status (current: ${request.status})`,
        code: "INVALID_STATE_TRANSITION",
      });
      return;
    }

    // BR-05 / AC-06: Reject or Return requires a reason
    if ((decision === "REJECT" || decision === "RETURN") && (!reason || typeof reason !== "string" || !reason.trim())) {
      res.status(400).json({
        error: "A reason is mandatory when rejecting or returning a request",
        code: "VALIDATION_ERROR",
      });
      return;
    }

    const nextStatus =
      decision === "APPROVE"
        ? "APPROVED"
        : decision === "REJECT"
          ? "REJECTED"
          : "RETURNED";

    // Validate state transition helper
    if (!isValidTransition(request.status, nextStatus)) {
      res.status(409).json({
        error: `Invalid status transition from ${request.status} to ${nextStatus}`,
        code: "INVALID_STATE_TRANSITION",
      });
      return;
    }

    const updated = await prisma.$transaction(async (tx) => {
      const result = await tx.purchaseRequest.updateMany({
        where: { id: requestId, reviewerId: currentUser.id, status: "PENDING_REVIEW" },
        data: { status: nextStatus },
      });
      if (result.count !== 1) return null;

      await tx.requestHistory.create({
        data: {
          requestId: request.id,
          actorId: currentUser.id,
          action: decision === "APPROVE" ? "APPROVED" : decision === "REJECT" ? "REJECTED" : "RETURNED",
          fromStatus: request.status,
          toStatus: nextStatus,
          reason: reason?.trim() || null,
        },
      });

      return tx.purchaseRequest.findUnique({
        where: { id: requestId },
        include: {
          requester: { select: { id: true, name: true, email: true } },
          reviewer: { select: { id: true, name: true, email: true } },
        },
      });
    });

    if (!updated) {
      res.status(409).json({
        error: "Request is no longer pending review",
        code: "INVALID_STATE_TRANSITION",
      });
      return;
    }

    res.status(200).json({ request: updated });
  } catch (error) {
    res.status(500).json({
      error: "Failed to process review decision",
      code: "INTERNAL_SERVER_ERROR",
    });
  }
});

// GET /api/requests/:id/history - full audit history timeline
router.get("/:id/history", async (req, res): Promise<void> => {
  const requestId = Number.parseInt(String(req.params.id), 10);
  if (Number.isNaN(requestId)) {
    res.status(400).json({ error: "Invalid request ID", code: "VALIDATION_ERROR" });
    return;
  }

  const currentUser = req.user!;

  try {
    const request = await prisma.purchaseRequest.findUnique({
      where: { id: requestId },
    });

    if (!request) {
      res.status(404).json({ error: "Purchase request not found", code: "NOT_FOUND" });
      return;
    }

    // Access check: only owning requester or assigned reviewer can view history
    if (currentUser.role === "REQUESTER" && request.requesterId !== currentUser.id) {
      res.status(403).json({
        error: "Access denied: cannot view history of another user's request",
        code: "ACCESS_DENIED",
      });
      return;
    }

    if (currentUser.role === "REVIEWER" && request.reviewerId !== currentUser.id) {
      res.status(403).json({
        error: "Access denied: request is not assigned to you",
        code: "ACCESS_DENIED",
      });
      return;
    }

    if (currentUser.role === "REVIEWER" && request.status === "DRAFT") {
      res.status(403).json({
        error: "Access denied: draft requests are visible only to their requester",
        code: "ACCESS_DENIED",
      });
      return;
    }

    const history = await prisma.requestHistory.findMany({
      where: {
        requestId,
        ...(currentUser.role === "REVIEWER"
          ? {
              OR: [
                { action: { notIn: ["CREATED", "EDITED"] } },
                { action: "EDITED", fromStatus: "PENDING_REVIEW" },
              ],
            }
          : {}),
      },
      include: {
        actor: { select: { id: true, name: true, email: true, role: true } },
      },
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    });

    res.status(200).json({ history });
  } catch (error) {
    res.status(500).json({
      error: "Failed to fetch request history",
      code: "INTERNAL_SERVER_ERROR",
    });
  }
});

export default router;
