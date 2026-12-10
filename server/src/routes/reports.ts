import { PurchaseRequestStatus, Prisma } from "@prisma/client";
import { Router } from "express";
import { requireAuth, requireRole } from "../middleware/auth";
import { prisma } from "../prisma";
import { parseDateFilter } from "../utils/dateFilters";
import { aggregateGroupedReportMetrics, reportStatuses } from "../utils/reports";

const router = Router();

router.use(requireAuth, requireRole(["REVIEWER"]));

function buildReportWhere(
  filters: { status?: unknown; startDate?: unknown; endDate?: unknown },
  reviewerId: number,
): { where: Prisma.PurchaseRequestWhereInput } | { error: string } {
  let status: PurchaseRequestStatus | undefined;
  if (filters.status !== undefined) {
    if (
      typeof filters.status !== "string" ||
      !reportStatuses.includes(filters.status as (typeof reportStatuses)[number])
    ) {
      return { error: `Invalid status filter. Valid values: ${reportStatuses.join(", ")}` };
    }
    status = filters.status as PurchaseRequestStatus;
  }

  const startDate = parseDateFilter(filters.startDate);
  if (startDate === null) {
    return { error: "Invalid startDate format. Use YYYY-MM-DD or an ISO timestamp." };
  }
  const endDate = parseDateFilter(filters.endDate, true);
  if (endDate === null) {
    return { error: "Invalid endDate format. Use YYYY-MM-DD or an ISO timestamp." };
  }
  if (startDate && endDate && startDate > endDate) {
    return { error: "startDate must not be after endDate." };
  }

  // Drafts are private to their Requester: Reviewer reports never include them.
  // An explicit DRAFT filter matches nothing (empty `in`) instead of widening scope.
  const statusScope: Prisma.PurchaseRequestWhereInput =
    status === "DRAFT"
      ? { status: { in: [] } }
      : status
        ? { status }
        : { status: { not: "DRAFT" } };

  return {
    where: {
      reviewerId,
      ...statusScope,
      ...(startDate || endDate
        ? { createdAt: { ...(startDate ? { gte: startDate } : {}), ...(endDate ? { lt: endDate } : {}) } }
        : {}),
    },
  };
}

router.get("/summary", async (req, res): Promise<void> => {
  const result = buildReportWhere(req.query, req.user!.id);
  if ("error" in result) {
    res.status(400).json({ error: result.error, code: "VALIDATION_ERROR" });
    return;
  }

  try {
    const grouped = await prisma.purchaseRequest.groupBy({
      by: ["status"],
      where: result.where,
      _count: { _all: true },
      _sum: { amount: true },
    });
    res.status(200).json(aggregateGroupedReportMetrics(grouped));
  } catch {
    res.status(500).json({
      error: "Failed to fetch report summary",
      code: "INTERNAL_SERVER_ERROR",
    });
  }
});

router.get("/requests", async (req, res): Promise<void> => {
  const result = buildReportWhere(req.query, req.user!.id);
  if ("error" in result) {
    res.status(400).json({ error: result.error, code: "VALIDATION_ERROR" });
    return;
  }

  try {
    const requests = await prisma.purchaseRequest.findMany({
      where: result.where,
      orderBy: { createdAt: "desc" },
    });
    res.status(200).json({ requests });
  } catch {
    res.status(500).json({
      error: "Failed to fetch report requests",
      code: "INTERNAL_SERVER_ERROR",
    });
  }
});

export default router;
