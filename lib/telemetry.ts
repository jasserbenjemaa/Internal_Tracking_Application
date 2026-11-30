/**
 * DDIA Chapter 2: Describing Performance — Latency Percentiles (pp. 31-36)
 *
 * Martin Kleppmann emphasizes:
 * "Arithmetic mean is not a good metric for typical response times... It is
 * better to use percentiles: p50 (median), p95, p99. High percentiles of
 * response times, also known as tail latencies, are important because they
 * directly affect the user experience."
 *
 * This utility tracks execution times in memory for critical operations
 * (sheet saves, task updates, database aggregations) and computes p50, p95, p99.
 */

type MetricPoint = {
  durationMs: number;
  timestamp: number;
  success: boolean;
};

const MAX_SAMPLES = 500;
const metricsStore = new Map<string, MetricPoint[]>();

export function recordLatency(operation: string, durationMs: number, success = true): void {
  let list = metricsStore.get(operation);
  if (!list) {
    list = [];
    metricsStore.set(operation, list);
  }

  list.push({ durationMs, timestamp: Date.now(), success });

  // Retain recent sample window (ring buffer behavior)
  if (list.length > MAX_SAMPLES) {
    list.splice(0, list.length - MAX_SAMPLES);
  }
}

export function computePercentile(sortedValues: number[], percentile: number): number {
  if (sortedValues.length === 0) return 0;
  const index = Math.ceil((percentile / 100) * sortedValues.length) - 1;
  return sortedValues[Math.max(0, Math.min(index, sortedValues.length - 1))];
}

export type OperationStats = {
  operation: string;
  count: number;
  successCount: number;
  failureCount: number;
  p50: number; // Median
  p90: number;
  p95: number; // Tail latency 95th percentile
  p99: number; // Tail latency 99th percentile
  min: number;
  max: number;
  mean: number;
};

export function getLatencyPercentiles(operation?: string): OperationStats[] {
  const operations = operation ? [operation] : Array.from(metricsStore.keys());

  return operations.map((op) => {
    const samples = metricsStore.get(op) ?? [];
    if (samples.length === 0) {
      return {
        operation: op,
        count: 0,
        successCount: 0,
        failureCount: 0,
        p50: 0,
        p90: 0,
        p95: 0,
        p99: 0,
        min: 0,
        max: 0,
        mean: 0,
      };
    }

    const durations = samples.map((s) => s.durationMs).sort((a, b) => a - b);
    const sum = durations.reduce((acc, v) => acc + v, 0);
    const successCount = samples.filter((s) => s.success).length;

    return {
      operation: op,
      count: samples.length,
      successCount,
      failureCount: samples.length - successCount,
      p50: Math.round(computePercentile(durations, 50) * 100) / 100,
      p90: Math.round(computePercentile(durations, 90) * 100) / 100,
      p95: Math.round(computePercentile(durations, 95) * 100) / 100,
      p99: Math.round(computePercentile(durations, 99) * 100) / 100,
      min: Math.round(durations[0] * 100) / 100,
      max: Math.round(durations[durations.length - 1] * 100) / 100,
      mean: Math.round((sum / durations.length) * 100) / 100,
    };
  });
}

/**
 * Automatically wraps an async block to capture execution duration and latency percentiles
 */
export async function measureLatency<T>(operation: string, fn: () => Promise<T>): Promise<T> {
  const start = performance.now();
  let success = true;
  try {
    return await fn();
  } catch (err) {
    success = false;
    throw err;
  } finally {
    const elapsed = performance.now() - start;
    recordLatency(operation, elapsed, success);
  }
}
