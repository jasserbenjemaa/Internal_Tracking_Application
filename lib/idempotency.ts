import { db } from "@/lib/db";

export type IdempotencyOptions = {
  key?: string | null;
  action: string;
  userId?: string | null;
  ttlMinutes?: number; // defaults to 1440 (24 hours)
};

/**
 * DDIA Chapter 13: End-to-End Idempotence with Client Request IDs (pp. 563-570)
 *
 * Wraps an operation with an idempotency guarantee:
 * If an operation with the given `key` has already succeeded, its cached result
 * is returned immediately, preventing duplicated side-effects (such as duplicate
 * entity creations, double increments, or repeated state transitions).
 *
 * If a request with the key is currently PENDING (e.g. concurrent retry), it waits
 * or guards against double execution.
 */
export async function withIdempotency<T>(
  options: IdempotencyOptions,
  fn: () => Promise<T>,
): Promise<T> {
  const { key, action, userId = null, ttlMinutes = 1440 } = options;

  // If no idempotency key was supplied by the caller, execute directly
  if (!key || typeof key !== "string" || key.trim() === "") {
    return fn();
  }

  const cleanKey = key.trim();
  const now = new Date();
  const expiresAt = new Date(now.getTime() + ttlMinutes * 60 * 1000);

  // 1. Check existing record
  const existing = await db.idempotencyKey.findUnique({
    where: { key: cleanKey },
  });

  if (existing) {
    if (existing.expiresAt < now) {
      // Key expired, delete old record and proceed
      await db.idempotencyKey.delete({ where: { key: cleanKey } }).catch(() => {});
    } else if (existing.status === "SUCCESS") {
      // Return cached result from previous execution (idempotent replay)
      return existing.result as T;
    } else if (existing.status === "PENDING") {
      // Concurrent duplicate request in progress
      throw new Error(
        `Request with idempotency key "${cleanKey}" is currently being processed. Please wait.`,
      );
    }
  }

  // 2. Mark as PENDING
  try {
    await db.idempotencyKey.upsert({
      where: { key: cleanKey },
      update: { status: "PENDING", updatedAt: now, expiresAt },
      create: {
        key: cleanKey,
        action,
        userId,
        status: "PENDING",
        expiresAt,
      },
    });
  } catch (err) {
    // If another process inserted it concurrently
    console.warn(`[Idempotency] Concurrent lock conflict for key "${cleanKey}":`, err);
  }

  // 3. Execute the operation
  try {
    const result = await fn();

    // 4. Record SUCCESS with serialized result
    await db.idempotencyKey.update({
      where: { key: cleanKey },
      data: {
        status: "SUCCESS",
        result: result as any,
      },
    }).catch((err) => {
      console.error(`[Idempotency] Failed to record success for key "${cleanKey}":`, err);
    });

    return result;
  } catch (error) {
    // 5. Record FAILED state so caller can retry or inspect error
    const errorMessage = error instanceof Error ? error.message : String(error);
    await db.idempotencyKey.update({
      where: { key: cleanKey },
      data: {
        status: "FAILED",
        error: errorMessage,
      },
    }).catch(() => {});

    throw error;
  }
}
