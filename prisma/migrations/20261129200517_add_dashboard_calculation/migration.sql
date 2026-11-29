-- CreateTable
CREATE TABLE "DashboardCalculation" (
    "key" TEXT NOT NULL,
    "data" JSONB NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DashboardCalculation_pkey" PRIMARY KEY ("key")
);
