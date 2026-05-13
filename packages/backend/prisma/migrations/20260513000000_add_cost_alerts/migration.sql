-- CreateTable
CREATE TABLE "CostAlert" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "scope" TEXT NOT NULL,
    "provider" TEXT,
    "threshold" DOUBLE PRECISION NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "lastTriggeredAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CostAlert_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CostAlertEvent" (
    "id" TEXT NOT NULL,
    "alertId" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "currentSpend" DOUBLE PRECISION NOT NULL,
    "threshold" DOUBLE PRECISION NOT NULL,
    "message" TEXT NOT NULL,
    "readAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CostAlertEvent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "CostAlert_projectId_enabled_idx" ON "CostAlert"("projectId", "enabled");

-- CreateIndex
CREATE INDEX "CostAlertEvent_projectId_readAt_idx" ON "CostAlertEvent"("projectId", "readAt");

-- CreateIndex
CREATE INDEX "CostAlertEvent_alertId_idx" ON "CostAlertEvent"("alertId");

-- AddForeignKey
ALTER TABLE "CostAlert" ADD CONSTRAINT "CostAlert_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CostAlertEvent" ADD CONSTRAINT "CostAlertEvent_alertId_fkey" FOREIGN KEY ("alertId") REFERENCES "CostAlert"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CostAlertEvent" ADD CONSTRAINT "CostAlertEvent_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
