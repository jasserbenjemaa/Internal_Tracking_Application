"use server";

import { getLatencyPercentiles, type OperationStats } from "@/lib/telemetry";
import { getAuditHistory } from "@/lib/audit";
import { getSession } from "@/lib/auth";

/**
 * DDIA Chapter 2: Latency Percentile Telemetry (p50, p95, p99)
 * Exposes server-side tail latencies for system SLO monitoring.
 */
export async function getSystemTelemetry(): Promise<OperationStats[]> {
  return getLatencyPercentiles();
}

/**
 * DDIA Chapter 12 & 13: System Audit History
 * Reads immutable append-only events for entities (Sheet, Task, Project).
 */
export async function getEntityAuditTrail(options?: {
  entityType?: "SHEET" | "TASK" | "PROJECT" | "ASSIGNMENT" | "USER";
  entityId?: string;
  limit?: number;
}) {
  const session = await getSession();
  if (!session?.userId) {
    throw new Error("Unauthorized");
  }
  return getAuditHistory(options);
}
