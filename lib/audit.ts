import { db } from "@/lib/db";

export type AuditEventParams = {
  entityType: "SHEET" | "TASK" | "PROJECT" | "ASSIGNMENT" | "USER";
  entityId: string;
  action: "CREATE" | "UPDATE" | "DELETE" | "STATUS_CHANGE" | "CONCURRENCY_CONFLICT";
  actorId?: string | null;
  actorEmail?: string | null;
  payload?: Record<string, unknown> | null;
};

/**
 * DDIA Chapter 12 & 13: Immutable Audit Event Log (pp. 503-512, 577)
 *
 * Implements an append-only event store representing state changes as immutable
 * facts. In Martin Kleppmann's architecture:
 * "The log is the source of truth, and mutable database tables are derived
 * caches/views of that stream."
 *
 * Recording audit events allows data provenance, forensic debugging of race
 * conditions, and point-in-time state reconstruction.
 */
export async function recordAuditEvent(params: AuditEventParams): Promise<void> {
  try {
    await db.auditEvent.create({
      data: {
        entityType: params.entityType,
        entityId: params.entityId,
        action: params.action,
        actorId: params.actorId ?? null,
        actorEmail: params.actorEmail ?? null,
        payload: (params.payload as any) ?? null,
      },
    });
  } catch (error) {
    // Audit logging should not crash the primary transaction, but should log a warning
    console.error("[AuditEvent] Failed to record audit log event:", error);
  }
}

/**
 * Retrieves the latest audit events for a given entity or system-wide
 */
export async function getAuditHistory(options?: {
  entityType?: "SHEET" | "TASK" | "PROJECT" | "ASSIGNMENT" | "USER";
  entityId?: string;
  limit?: number;
}) {
  const { entityType, entityId, limit = 50 } = options ?? {};
  return db.auditEvent.findMany({
    where: {
      ...(entityType ? { entityType } : {}),
      ...(entityId ? { entityId } : {}),
    },
    orderBy: { createdAt: "desc" },
    take: limit,
  });
}
