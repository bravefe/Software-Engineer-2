-- CreateIndex
CREATE INDEX "PurchaseRequest_requesterId_createdAt_idx" ON "PurchaseRequest"("requesterId", "createdAt");

-- CreateIndex
CREATE INDEX "PurchaseRequest_requesterId_status_createdAt_idx" ON "PurchaseRequest"("requesterId", "status", "createdAt");

-- CreateIndex
CREATE INDEX "PurchaseRequest_reviewerId_createdAt_idx" ON "PurchaseRequest"("reviewerId", "createdAt");

-- CreateIndex
CREATE INDEX "PurchaseRequest_reviewerId_status_createdAt_idx" ON "PurchaseRequest"("reviewerId", "status", "createdAt");
