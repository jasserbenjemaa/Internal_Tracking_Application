import { db } from "@/lib/db";
import type { ProjectStatus, TaskStatus } from "@/app/generated/prisma/enums";
import { getUserKpiForRole } from "@/lib/kpi";

export const DELIVERY_STATUS_COLUMN_ID = "statusLLTDate";
export const DELIVERED_VALUE = "Delivered";
const AT_RISK_WINDOW_DAYS = 14;
const TREND_DAYS = 14;

export type ProjectHealth = "ON_TRACK" | "AT_RISK" | "DELAYED" | "COMPLETED";

export type ProjectProgressItem = {
  id: string;
  name: string;
  value: number;
};

export type ProjectStatusStat = {
  status: ProjectStatus;
  count: number;
};

export type ProjectHealthCount = {
  health: ProjectHealth;
  count: number;
};

export type DeliveryTrendPoint = {
  day: string;
  delivered: number;
};

export type Specialty = "HLT" | "LLR" | "LLT" | "Code Review" | "Architecture";

export type ConsultantRow = {
  id: string;
  name: string;
  specialty: Specialty;
  progression: number;
  projects: string[];
  kpi: number;
};

export type ManagerRow = {
  id: string;
  name: string;
  projects: string[];
  progression: number;
  completionRate: number;
};

const STATUS_ORDER: ProjectStatus[] = [
  "PLANNED",
  "ACTIVE",
  "ON_HOLD",
  "COMPLETED",
];

const HEALTH_ORDER: ProjectHealth[] = [
  "ON_TRACK",
  "AT_RISK",
  "DELAYED",
  "COMPLETED",
];

export const TASK_STATUS_TO_SHEET_STATUS: Record<TaskStatus, string> = {
  IN_PROGRESS: "In progress",
  READY_FOR_DRY_RUN: "Ready for dry run",
  DRY_RUN_IN_PROGRESS: "Dry run in progress",
  READY_FOR_TC: "Ready for TC",
  TC_DONE: "TC Done",
  TC_CORRECTION: "TC Correction",
  READY_FOR_QC: "Ready for QC",
  READY_FOR_DELIVERY: "Ready for Delivery",
  DELIVERED: "Delivered",
  OUT_OF_SCOPE: "Out of scope",
  BLOCKED: "Blocked",
};

export function deriveProjectHealth(
  status: ProjectStatus,
  deliveryDate: Date | null,
): ProjectHealth {
  if (status === "COMPLETED") return "COMPLETED";

  const now = Date.now();
  if (deliveryDate && deliveryDate.getTime() < now) return "DELAYED";

  if (status === "ON_HOLD") return "AT_RISK";
  if (deliveryDate) {
    const msUntilDue = deliveryDate.getTime() - now;
    const daysUntilDue = msUntilDue / (1000 * 60 * 60 * 24);
    if (daysUntilDue <= AT_RISK_WINDOW_DAYS) return "AT_RISK";
  }

  return "ON_TRACK";
}

function normalizeStatusLabel(status: string): string {
  if (status === "Out of scop") return "Out of scope";
  return status;
}

// ---------------------------------------------------------------------------
// 1. GLOBAL PIPELINE STATS
// ---------------------------------------------------------------------------

export type SheetTally = {
  total: number;
  tally: Record<string, number>;
  projectId?: string | null;
};

export type GlobalPipelineCache = {
  total: number;
  tally: Record<string, number>;
  perSheet: Record<string, SheetTally>;
};

export async function getCachedGlobalPipelineStats(): Promise<{
  success: true;
  total: number;
  stats: { label: string; count: number }[];
}> {
  try {
    const record = await db.dashboardCalculation.findUnique({
      where: { key: "global_pipeline_stats" },
    });

    if (record && record.data) {
      const data = record.data as unknown as GlobalPipelineCache;
      const stats = Object.entries(data.tally || {})
        .map(([label, count]) => ({ label, count }))
        .sort((a, b) => b.count - a.count);
      return { success: true, total: data.total || 0, stats };
    }
  } catch (error) {
    console.warn("Failed reading cached pipeline stats, calculating baseline:", error);
  }

  return calculateAndSaveGlobalPipelineBaseline();
}

export async function calculateAndSaveGlobalPipelineBaseline(): Promise<{
  success: true;
  total: number;
  stats: { label: string; count: number }[];
}> {
  const sheets = await db.sheet.findMany({
    where: { kind: "PROGRESS" },
    select: { id: true, projectId: true, rows: true },
  });

  let total = 0;
  const tally: Record<string, number> = {};
  const perSheet: Record<string, SheetTally> = {};

  for (const sheet of sheets) {
    if (!Array.isArray(sheet.rows)) continue;

    let sheetTotal = 0;
    const sheetTally: Record<string, number> = {};

    const rows = sheet.rows as Record<string, string>[];
    for (const row of rows) {
      let status = row[DELIVERY_STATUS_COLUMN_ID];
      if (!status) continue;
      status = normalizeStatusLabel(status);

      sheetTally[status] = (sheetTally[status] || 0) + 1;
      sheetTotal++;

      tally[status] = (tally[status] || 0) + 1;
      total++;
    }

    perSheet[sheet.id] = {
      total: sheetTotal,
      tally: sheetTally,
      projectId: sheet.projectId,
    };
  }

  const cacheData: GlobalPipelineCache = { total, tally, perSheet };

  try {
    await db.dashboardCalculation.upsert({
      where: { key: "global_pipeline_stats" },
      create: { key: "global_pipeline_stats", data: cacheData as any },
      update: { data: cacheData as any },
    });
  } catch (saveError) {
    console.error("Failed saving pipeline baseline to cache:", saveError);
  }

  const stats = Object.entries(tally)
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count);

  return { success: true, total, stats };
}

// ---------------------------------------------------------------------------
// 2. ACTIVE PROJECT PROGRESS
// ---------------------------------------------------------------------------

export type ActiveProjectProgressItem = {
  id: string;
  name: string;
  value: number;
  delivered: number;
  total: number;
};

export type ActiveProjectProgressCache = {
  projects: Record<string, ActiveProjectProgressItem>;
};

export async function getCachedActiveProjectProgress(): Promise<{
  success: true;
  projects: ProjectProgressItem[];
}> {
  try {
    const record = await db.dashboardCalculation.findUnique({
      where: { key: "active_project_progress" },
    });

    if (record && record.data) {
      const data = record.data as unknown as ActiveProjectProgressCache;
      const list = Object.values(data.projects || {})
        .map((p) => ({ id: p.id, name: p.name, value: p.value }))
        .sort((a, b) => b.value - a.value);
      return { success: true, projects: list };
    }
  } catch (error) {
    console.warn("Failed reading cached active project progress, calculating baseline:", error);
  }

  return calculateAndSaveActiveProjectProgressBaseline();
}

export async function calculateAndSaveActiveProjectProgressBaseline(): Promise<{
  success: true;
  projects: ProjectProgressItem[];
}> {
  const projects = await db.project.findMany({
    where: { status: "ACTIVE" },
    select: {
      id: true,
      name: true,
      sheets: {
        where: { kind: "PROGRESS" },
        take: 1,
        select: { rows: true },
      },
    },
  });

  const cacheMap: Record<string, ActiveProjectProgressItem> = {};

  for (const p of projects) {
    if (!p.sheets[0] || !Array.isArray(p.sheets[0].rows) || p.sheets[0].rows.length === 0) {
      continue;
    }
    const rows = p.sheets[0].rows as Record<string, string>[];
    const delivered = rows.filter(
      (r) => r[DELIVERY_STATUS_COLUMN_ID] === DELIVERED_VALUE,
    ).length;
    const value = Math.round((delivered / rows.length) * 100);

    cacheMap[p.id] = {
      id: p.id,
      name: p.name,
      value,
      delivered,
      total: rows.length,
    };
  }

  try {
    await db.dashboardCalculation.upsert({
      where: { key: "active_project_progress" },
      create: { key: "active_project_progress", data: { projects: cacheMap } as any },
      update: { data: { projects: cacheMap } as any },
    });
  } catch (err) {
    console.error("Failed saving active project progress baseline:", err);
  }

  const list = Object.values(cacheMap)
    .map((p) => ({ id: p.id, name: p.name, value: p.value }))
    .sort((a, b) => b.value - a.value);

  return { success: true, projects: list };
}

// ---------------------------------------------------------------------------
// 3. PROJECT STATUS OVERVIEW & HEALTH
// ---------------------------------------------------------------------------

export type ProjectStatusOverviewCache = {
  total: number;
  statusCounts: Record<ProjectStatus, number>;
  healthCounts: Record<ProjectHealth, number>;
  projects: Record<
    string,
    {
      id: string;
      name: string;
      status: ProjectStatus;
      deliveryDate: string | null;
      health: ProjectHealth;
    }
  >;
};

async function getOrComputeProjectStatusCache(): Promise<ProjectStatusOverviewCache> {
  try {
    const record = await db.dashboardCalculation.findUnique({
      where: { key: "project_status_overview" },
    });

    if (record && record.data) {
      return record.data as unknown as ProjectStatusOverviewCache;
    }
  } catch (error) {
    console.warn("Failed reading cached project status overview:", error);
  }

  return calculateAndSaveProjectStatusBaseline();
}

export async function calculateAndSaveProjectStatusBaseline(): Promise<ProjectStatusOverviewCache> {
  const allProjects = await db.project.findMany({
    select: { id: true, name: true, status: true, deliveryDate: true },
  });

  const statusCounts: Record<ProjectStatus, number> = {
    PLANNED: 0,
    ACTIVE: 0,
    ON_HOLD: 0,
    COMPLETED: 0,
  };

  const healthCounts: Record<ProjectHealth, number> = {
    ON_TRACK: 0,
    AT_RISK: 0,
    DELAYED: 0,
    COMPLETED: 0,
  };

  const projectsMap: ProjectStatusOverviewCache["projects"] = {};

  for (const p of allProjects) {
    statusCounts[p.status] = (statusCounts[p.status] || 0) + 1;
    const health = deriveProjectHealth(p.status, p.deliveryDate);
    healthCounts[health] = (healthCounts[health] || 0) + 1;

    projectsMap[p.id] = {
      id: p.id,
      name: p.name,
      status: p.status,
      deliveryDate: p.deliveryDate ? p.deliveryDate.toISOString() : null,
      health,
    };
  }

  const cache: ProjectStatusOverviewCache = {
    total: allProjects.length,
    statusCounts,
    healthCounts,
    projects: projectsMap,
  };

  try {
    await db.dashboardCalculation.upsert({
      where: { key: "project_status_overview" },
      create: { key: "project_status_overview", data: cache as any },
      update: { data: cache as any },
    });
  } catch (err) {
    console.error("Failed saving project status overview baseline:", err);
  }

  return cache;
}

export async function getCachedProjectStatusOverview(): Promise<{
  success: true;
  stats: ProjectStatusStat[];
}> {
  const cache = await getOrComputeProjectStatusCache();
  const stats = STATUS_ORDER.map((status) => ({
    status,
    count: cache.statusCounts[status] ?? 0,
  }));
  return { success: true, stats };
}

export async function getCachedProjectStatusCounts(): Promise<{
  success: true;
  total: number;
  counts: { status: ProjectStatus; count: number }[];
}> {
  const cache = await getOrComputeProjectStatusCache();
  const counts = STATUS_ORDER.map((status) => ({
    status,
    count: cache.statusCounts[status] ?? 0,
  }));
  const total = counts.reduce((acc, c) => acc + c.count, 0);
  return { success: true, total, counts };
}

export async function getCachedProjectStatusHealth(): Promise<{
  success: true;
  total: number;
  counts: ProjectHealthCount[];
}> {
  const cache = await getOrComputeProjectStatusCache();
  const counts = HEALTH_ORDER.map((health) => ({
    health,
    count: cache.healthCounts[health] ?? 0,
  }));
  return { success: true, total: cache.total ?? 0, counts };
}

// ---------------------------------------------------------------------------
// 4. TASK DELIVERY TREND
// ---------------------------------------------------------------------------

export type TaskDeliveryTrendCache = {
  startDate: string; // YYYY-MM-DD
  points: DeliveryTrendPoint[];
};

export async function getCachedTaskDeliveryTrend(): Promise<DeliveryTrendPoint[]> {
  const now = new Date();
  const start = new Date(now);
  start.setUTCDate(start.getUTCDate() - (TREND_DAYS - 1));
  start.setUTCHours(0, 0, 0, 0);
  const startKey = start.toISOString().slice(0, 10);

  try {
    const record = await db.dashboardCalculation.findUnique({
      where: { key: "task_delivery_trend" },
    });

    if (record && record.data) {
      const data = record.data as unknown as TaskDeliveryTrendCache;
      // If the cached rolling window matches today's start date, return directly
      if (data.startDate === startKey && Array.isArray(data.points) && data.points.length > 0) {
        return data.points;
      }
    }
  } catch (error) {
    console.warn("Failed reading cached delivery trend:", error);
  }

  return calculateAndSaveTaskDeliveryTrendBaseline();
}

export async function calculateAndSaveTaskDeliveryTrendBaseline(): Promise<DeliveryTrendPoint[]> {
  const start = new Date();
  start.setUTCDate(start.getUTCDate() - (TREND_DAYS - 1));
  start.setUTCHours(0, 0, 0, 0);
  const startKey = start.toISOString().slice(0, 10);

  const delivered = await db.task.findMany({
    where: { status: "DELIVERED", updatedAt: { gte: start } },
    select: { updatedAt: true },
  });

  const dayKey = (d: Date) => d.toISOString().slice(0, 10);
  const counts = new Map<string, number>();

  for (let i = 0; i < TREND_DAYS; i++) {
    const d = new Date(start);
    d.setUTCDate(d.getUTCDate() + i);
    counts.set(dayKey(d), 0);
  }

  for (const task of delivered) {
    const key = dayKey(task.updatedAt);
    if (counts.has(key)) counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  const points: DeliveryTrendPoint[] = [...counts.entries()].map(([key, count]) => {
    const [, month, day] = key.split("-");
    return { day: `${month}/${day}`, delivered: count };
  });

  try {
    await db.dashboardCalculation.upsert({
      where: { key: "task_delivery_trend" },
      create: { key: "task_delivery_trend", data: { startDate: startKey, points } as any },
      update: { data: { startDate: startKey, points } as any },
    });
  } catch (err) {
    console.error("Failed saving task delivery trend baseline:", err);
  }

  return points;
}

// ---------------------------------------------------------------------------
// 5. TEAM OVERVIEW (CONSULTANTS & MANAGERS)
// ---------------------------------------------------------------------------

const ARTIFACT_TO_SPECIALTY: Record<string, Specialty> = {
  HLT: "HLT",
  LLR: "LLR",
  LLT: "LLT",
  CODE_REVIEW: "Code Review",
  ARCHITECTURE: "Architecture",
};

export async function getCachedConsultantsOverview(): Promise<ConsultantRow[]> {
  try {
    const record = await db.dashboardCalculation.findUnique({
      where: { key: "team_consultants_overview" },
    });

    if (record && record.data) {
      return record.data as unknown as ConsultantRow[];
    }
  } catch (error) {
    console.warn("Failed reading cached consultants overview:", error);
  }

  return calculateAndSaveConsultantsOverviewBaseline();
}

export async function calculateAndSaveConsultantsOverviewBaseline(): Promise<ConsultantRow[]> {
  const consultants = await db.user.findMany({
    where: { role: "CONSULTANT" },
    select: {
      id: true,
      name: true,
      artifact_type: true,
      assignments: { select: { projectName: true } },
    },
    orderBy: { name: "asc" },
  });

  const rows = await Promise.all(
    consultants.map(async (c) => {
      const [assignedCount, deliveredCount, llrKpi] = await Promise.all([
        db.task.count({ where: { assigneeLLRId: c.id } }),
        db.task.count({
          where: { assigneeLLRId: c.id, status: "DELIVERED" },
        }),
        getUserKpiForRole(c.id, "LLR"),
      ]);

      const progression =
        assignedCount > 0
          ? Math.round((deliveredCount / assignedCount) * 100)
          : 0;

      const projects = [...new Set(c.assignments.map((a) => a.projectName))];

      return {
        id: c.id,
        name: c.name,
        specialty: c.artifact_type
          ? (ARTIFACT_TO_SPECIALTY[c.artifact_type] ?? "LLR")
          : "LLR",
        progression,
        projects,
        kpi: Math.round(llrKpi.kpi),
      };
    }),
  );

  try {
    await db.dashboardCalculation.upsert({
      where: { key: "team_consultants_overview" },
      create: { key: "team_consultants_overview", data: rows as any },
      update: { data: rows as any },
    });
  } catch (err) {
    console.error("Failed saving consultants overview baseline:", err);
  }

  return rows;
}

export async function getCachedEngagementManagersOverview(): Promise<ManagerRow[]> {
  try {
    const record = await db.dashboardCalculation.findUnique({
      where: { key: "team_managers_overview" },
    });

    if (record && record.data) {
      return record.data as unknown as ManagerRow[];
    }
  } catch (error) {
    console.warn("Failed reading cached engagement managers overview:", error);
  }

  return calculateAndSaveEngagementManagersOverviewBaseline();
}

export async function calculateAndSaveEngagementManagersOverviewBaseline(): Promise<ManagerRow[]> {
  const managers = await db.user.findMany({
    where: { role: "ENGAGEMENT_MANAGER" },
    select: {
      id: true,
      name: true,
      assignments: {
        select: {
          projectId: true,
          projectName: true,
          project: { select: { status: true } },
        },
      },
    },
    orderBy: { name: "asc" },
  });

  const rows = await Promise.all(
    managers.map(async (m) => {
      const liveAssignments = m.assignments.filter((a) => a.project);
      const projectIds = [
        ...new Set(liveAssignments.map((a) => a.projectId as string)),
      ];
      const projects = [...new Set(m.assignments.map((a) => a.projectName))];

      const totalProjects = new Set(liveAssignments.map((a) => a.projectId)).size;
      const completedProjects = new Set(
        liveAssignments
          .filter((a) => a.project!.status === "COMPLETED")
          .map((a) => a.projectId),
      ).size;
      const completionRate =
        totalProjects > 0
          ? Math.round((completedProjects / totalProjects) * 100)
          : 0;

      const [totalTasks, deliveredTasks] = projectIds.length
        ? await Promise.all([
            db.task.count({ where: { projectId: { in: projectIds } } }),
            db.task.count({
              where: { projectId: { in: projectIds }, status: "DELIVERED" },
            }),
          ])
        : [0, 0];
      const progression =
        totalTasks > 0 ? Math.round((deliveredTasks / totalTasks) * 100) : 0;

      return {
        id: m.id,
        name: m.name,
        projects,
        progression,
        completionRate,
      };
    }),
  );

  try {
    await db.dashboardCalculation.upsert({
      where: { key: "team_managers_overview" },
      create: { key: "team_managers_overview", data: rows as any },
      update: { data: rows as any },
    });
  } catch (err) {
    console.error("Failed saving engagement managers overview baseline:", err);
  }

  return rows;
}

// ===========================================================================
// INCREMENTAL UPDATE ENGINE (WHEN NEW DATA GETS INTO DATABASE)
// ===========================================================================

/**
 * When a sheet is saved, update the saved pipeline calculations and project progress
 * incrementally: only replace the old sheet tally with the new one and adjust the global total/tally by the difference.
 */
export async function onSheetSavedIncremental(
  sheetId: string,
  projectId: string | null,
  rows: Record<string, string>[],
): Promise<void> {
  try {
    // 1. Calculate tally for this single sheet
    let sheetTotal = 0;
    const sheetTally: Record<string, number> = {};
    let deliveredCount = 0;

    for (const row of rows) {
      let status = row[DELIVERY_STATUS_COLUMN_ID];
      if (!status) continue;
      status = normalizeStatusLabel(status);

      sheetTally[status] = (sheetTally[status] || 0) + 1;
      sheetTotal++;

      if (status === DELIVERED_VALUE) {
        deliveredCount++;
      }
    }

    // 2. Fetch current pipeline cache (or create baseline if not exists)
    let pipelineRecord = await db.dashboardCalculation.findUnique({
      where: { key: "global_pipeline_stats" },
    });

    let pipelineCache: GlobalPipelineCache;
    if (!pipelineRecord || !pipelineRecord.data) {
      // Baseline will compute everything and include this sheet
      await calculateAndSaveGlobalPipelineBaseline();
    } else {
      pipelineCache = pipelineRecord.data as unknown as GlobalPipelineCache;
      if (!pipelineCache.perSheet) pipelineCache.perSheet = {};
      if (!pipelineCache.tally) pipelineCache.tally = {};

      const oldSheet = pipelineCache.perSheet[sheetId];

      // Subtract old counts for this sheet
      if (oldSheet && oldSheet.tally) {
        for (const [st, cnt] of Object.entries(oldSheet.tally)) {
          pipelineCache.tally[st] = Math.max(0, (pipelineCache.tally[st] || 0) - cnt);
          if (pipelineCache.tally[st] === 0) {
            delete pipelineCache.tally[st];
          }
        }
        pipelineCache.total = Math.max(0, (pipelineCache.total || 0) - oldSheet.total);
      }

      // Add new counts for this sheet
      for (const [st, cnt] of Object.entries(sheetTally)) {
        pipelineCache.tally[st] = (pipelineCache.tally[st] || 0) + cnt;
      }
      pipelineCache.total = (pipelineCache.total || 0) + sheetTotal;
      pipelineCache.perSheet[sheetId] = {
        total: sheetTotal,
        tally: sheetTally,
        projectId,
      };

      await db.dashboardCalculation.upsert({
        where: { key: "global_pipeline_stats" },
        create: { key: "global_pipeline_stats", data: pipelineCache as any },
        update: { data: pipelineCache as any },
      });
    }

    // 3. Update active project progress incrementally if project-linked
    if (projectId) {
      const project = await db.project.findUnique({
        where: { id: projectId },
        select: { id: true, name: true, status: true },
      });

      if (project && project.status === "ACTIVE") {
        const progressValue = sheetTotal > 0 ? Math.round((deliveredCount / sheetTotal) * 100) : 0;

        const progressRecord = await db.dashboardCalculation.findUnique({
          where: { key: "active_project_progress" },
        });

        if (progressRecord && progressRecord.data) {
          const cache = progressRecord.data as unknown as ActiveProjectProgressCache;
          if (!cache.projects) cache.projects = {};
          cache.projects[projectId] = {
            id: project.id,
            name: project.name,
            value: progressValue,
            delivered: deliveredCount,
            total: sheetTotal,
          };

          await db.dashboardCalculation.upsert({
            where: { key: "active_project_progress" },
            create: { key: "active_project_progress", data: cache as any },
            update: { data: cache as any },
          });
        } else {
          await calculateAndSaveActiveProjectProgressBaseline();
        }
      }
    }
  } catch (err) {
    console.error("Error in onSheetSavedIncremental:", err);
  }
}

/**
 * When a task status is updated (e.g. via Kanban drag-and-drop),
 * adjust the saved pipeline tally, project progress, and 14-day trend in O(1).
 */
export async function onTaskStatusChangedIncremental(
  projectId: string,
  oldStatus: TaskStatus,
  newStatus: TaskStatus,
): Promise<void> {
  if (oldStatus === newStatus) return;

  const oldLabel = TASK_STATUS_TO_SHEET_STATUS[oldStatus];
  const newLabel = TASK_STATUS_TO_SHEET_STATUS[newStatus];

  try {
    // 1. Update pipeline stats tally
    const pipelineRecord = await db.dashboardCalculation.findUnique({
      where: { key: "global_pipeline_stats" },
    });

    if (pipelineRecord && pipelineRecord.data) {
      const cache = pipelineRecord.data as unknown as GlobalPipelineCache;
      if (cache.tally) {
        if (oldLabel) {
          cache.tally[oldLabel] = Math.max(0, (cache.tally[oldLabel] || 0) - 1);
          if (cache.tally[oldLabel] === 0) delete cache.tally[oldLabel];
        }
        if (newLabel) {
          cache.tally[newLabel] = (cache.tally[newLabel] || 0) + 1;
        }

        await db.dashboardCalculation.upsert({
          where: { key: "global_pipeline_stats" },
          create: { key: "global_pipeline_stats", data: cache as any },
          update: { data: cache as any },
        });
      }
    }

    // 2. If delivery status changed, update active project progress
    const wasDelivered = oldStatus === "DELIVERED";
    const isDelivered = newStatus === "DELIVERED";

    if (wasDelivered !== isDelivered) {
      const progressRecord = await db.dashboardCalculation.findUnique({
        where: { key: "active_project_progress" },
      });

      if (progressRecord && progressRecord.data) {
        const cache = progressRecord.data as unknown as ActiveProjectProgressCache;
        if (cache.projects && cache.projects[projectId]) {
          const item = cache.projects[projectId];
          if (isDelivered) {
            item.delivered = (item.delivered || 0) + 1;
          } else {
            item.delivered = Math.max(0, (item.delivered || 0) - 1);
          }
          if (item.total > 0) {
            item.value = Math.round((item.delivered / item.total) * 100);
          }

          await db.dashboardCalculation.upsert({
            where: { key: "active_project_progress" },
            create: { key: "active_project_progress", data: cache as any },
            update: { data: cache as any },
          });
        }
      }
    }

    // 3. If newly delivered, increment today's delivery trend point
    if (isDelivered) {
      const trendRecord = await db.dashboardCalculation.findUnique({
        where: { key: "task_delivery_trend" },
      });

      if (trendRecord && trendRecord.data) {
        const cache = trendRecord.data as unknown as TaskDeliveryTrendCache;
        if (Array.isArray(cache.points) && cache.points.length > 0) {
          const todayPoint = cache.points[cache.points.length - 1];
          if (todayPoint) {
            todayPoint.delivered = (todayPoint.delivered || 0) + 1;

            await db.dashboardCalculation.upsert({
              where: { key: "task_delivery_trend" },
              create: { key: "task_delivery_trend", data: cache as any },
              update: { data: cache as any },
            });
          }
        }
      }
    }
  } catch (err) {
    console.error("Error in onTaskStatusChangedIncremental:", err);
  }
}

/**
 * When a new project is created, add it directly to the saved calculations.
 */
export async function onProjectCreatedIncremental(project: {
  id: string;
  name: string;
  status: ProjectStatus;
  deliveryDate?: Date | null;
}): Promise<void> {
  try {
    const health = deriveProjectHealth(project.status, project.deliveryDate ?? null);

    const record = await db.dashboardCalculation.findUnique({
      where: { key: "project_status_overview" },
    });

    if (record && record.data) {
      const cache = record.data as unknown as ProjectStatusOverviewCache;
      cache.total = (cache.total || 0) + 1;
      cache.statusCounts[project.status] = (cache.statusCounts[project.status] || 0) + 1;
      cache.healthCounts[health] = (cache.healthCounts[health] || 0) + 1;
      if (!cache.projects) cache.projects = {};
      cache.projects[project.id] = {
        id: project.id,
        name: project.name,
        status: project.status,
        deliveryDate: project.deliveryDate ? project.deliveryDate.toISOString() : null,
        health,
      };

      await db.dashboardCalculation.upsert({
        where: { key: "project_status_overview" },
        create: { key: "project_status_overview", data: cache as any },
        update: { data: cache as any },
      });
    } else {
      await calculateAndSaveProjectStatusBaseline();
    }
  } catch (err) {
    console.error("Error in onProjectCreatedIncremental:", err);
  }
}

/**
 * When a project is updated (status or delivery date), adjust saved calculations.
 */
export async function onProjectUpdatedIncremental(
  oldProject: { id: string; name: string; status: ProjectStatus; deliveryDate: Date | null },
  updatedProject: { id: string; name: string; status: ProjectStatus; deliveryDate: Date | null },
): Promise<void> {
  try {
    const oldHealth = deriveProjectHealth(oldProject.status, oldProject.deliveryDate);
    const newHealth = deriveProjectHealth(updatedProject.status, updatedProject.deliveryDate);

    // 1. Update project status and health counts
    const record = await db.dashboardCalculation.findUnique({
      where: { key: "project_status_overview" },
    });

    if (record && record.data) {
      const cache = record.data as unknown as ProjectStatusOverviewCache;

      if (oldProject.status !== updatedProject.status) {
        cache.statusCounts[oldProject.status] = Math.max(0, (cache.statusCounts[oldProject.status] || 0) - 1);
        cache.statusCounts[updatedProject.status] = (cache.statusCounts[updatedProject.status] || 0) + 1;
      }

      if (oldHealth !== newHealth) {
        cache.healthCounts[oldHealth] = Math.max(0, (cache.healthCounts[oldHealth] || 0) - 1);
        cache.healthCounts[newHealth] = (cache.healthCounts[newHealth] || 0) + 1;
      }

      if (!cache.projects) cache.projects = {};
      cache.projects[updatedProject.id] = {
        id: updatedProject.id,
        name: updatedProject.name,
        status: updatedProject.status,
        deliveryDate: updatedProject.deliveryDate ? updatedProject.deliveryDate.toISOString() : null,
        health: newHealth,
      };

      await db.dashboardCalculation.upsert({
        where: { key: "project_status_overview" },
        create: { key: "project_status_overview", data: cache as any },
        update: { data: cache as any },
      });
    }

    // 2. Adjust active project progress if status flipped to/from ACTIVE
    if (oldProject.status !== updatedProject.status) {
      const progressRecord = await db.dashboardCalculation.findUnique({
        where: { key: "active_project_progress" },
      });

      if (progressRecord && progressRecord.data) {
        const cache = progressRecord.data as unknown as ActiveProjectProgressCache;
        if (!cache.projects) cache.projects = {};

        if (updatedProject.status === "ACTIVE") {
          // Newly active: calculate progress for this single project
          const sheet = await db.sheet.findFirst({
            where: { projectId: updatedProject.id, kind: "PROGRESS" },
            select: { rows: true },
          });
          const rows = Array.isArray(sheet?.rows) ? (sheet!.rows as Record<string, string>[]) : [];
          const delivered = rows.filter((r) => r[DELIVERY_STATUS_COLUMN_ID] === DELIVERED_VALUE).length;
          const value = rows.length > 0 ? Math.round((delivered / rows.length) * 100) : 0;

          cache.projects[updatedProject.id] = {
            id: updatedProject.id,
            name: updatedProject.name,
            value,
            delivered,
            total: rows.length,
          };
        } else {
          // No longer active: remove
          delete cache.projects[updatedProject.id];
        }

        await db.dashboardCalculation.upsert({
          where: { key: "active_project_progress" },
          create: { key: "active_project_progress", data: cache as any },
          update: { data: cache as any },
        });
      }
    } else if (updatedProject.status === "ACTIVE" && oldProject.name !== updatedProject.name) {
      // Name changed on active project
      const progressRecord = await db.dashboardCalculation.findUnique({
        where: { key: "active_project_progress" },
      });
      if (progressRecord && progressRecord.data) {
        const cache = progressRecord.data as unknown as ActiveProjectProgressCache;
        if (cache.projects && cache.projects[updatedProject.id]) {
          cache.projects[updatedProject.id].name = updatedProject.name;
          await db.dashboardCalculation.upsert({
            where: { key: "active_project_progress" },
            create: { key: "active_project_progress", data: cache as any },
            update: { data: cache as any },
          });
        }
      }
    }
  } catch (err) {
    console.error("Error in onProjectUpdatedIncremental:", err);
  }
}

/**
 * When a project is deleted, decrement counts and clean up saved data.
 */
export async function onProjectDeletedIncremental(projectId: string): Promise<void> {
  try {
    // 1. Remove from project status overview
    const record = await db.dashboardCalculation.findUnique({
      where: { key: "project_status_overview" },
    });

    if (record && record.data) {
      const cache = record.data as unknown as ProjectStatusOverviewCache;
      const proj = cache.projects?.[projectId];
      if (proj) {
        cache.total = Math.max(0, (cache.total || 0) - 1);
        cache.statusCounts[proj.status] = Math.max(0, (cache.statusCounts[proj.status] || 0) - 1);
        cache.healthCounts[proj.health] = Math.max(0, (cache.healthCounts[proj.health] || 0) - 1);
        delete cache.projects[projectId];

        await db.dashboardCalculation.upsert({
          where: { key: "project_status_overview" },
          create: { key: "project_status_overview", data: cache as any },
          update: { data: cache as any },
        });
      }
    }

    // 2. Remove from active project progress
    const progressRecord = await db.dashboardCalculation.findUnique({
      where: { key: "active_project_progress" },
    });
    if (progressRecord && progressRecord.data) {
      const cache = progressRecord.data as unknown as ActiveProjectProgressCache;
      if (cache.projects && cache.projects[projectId]) {
        delete cache.projects[projectId];
        await db.dashboardCalculation.upsert({
          where: { key: "active_project_progress" },
          create: { key: "active_project_progress", data: cache as any },
          update: { data: cache as any },
        });
      }
    }

    // 3. Remove project's sheets from pipeline stats
    const pipelineRecord = await db.dashboardCalculation.findUnique({
      where: { key: "global_pipeline_stats" },
    });
    if (pipelineRecord && pipelineRecord.data) {
      const cache = pipelineRecord.data as unknown as GlobalPipelineCache;
      if (cache.perSheet && cache.tally) {
        let changed = false;
        for (const [sheetId, sheetData] of Object.entries(cache.perSheet)) {
          if (sheetData.projectId === projectId) {
            for (const [st, cnt] of Object.entries(sheetData.tally)) {
              cache.tally[st] = Math.max(0, (cache.tally[st] || 0) - cnt);
              if (cache.tally[st] === 0) delete cache.tally[st];
            }
            cache.total = Math.max(0, (cache.total || 0) - sheetData.total);
            delete cache.perSheet[sheetId];
            changed = true;
          }
        }

        if (changed) {
          await db.dashboardCalculation.upsert({
            where: { key: "global_pipeline_stats" },
            create: { key: "global_pipeline_stats", data: cache as any },
            update: { data: cache as any },
          });
        }
      }
    }
  } catch (err) {
    console.error("Error in onProjectDeletedIncremental:", err);
  }
}

/**
 * When a sheet is deleted, remove its tally from pipeline stats and project progress.
 */
export async function onSheetDeletedIncremental(sheetId: string): Promise<void> {
  try {
    const pipelineRecord = await db.dashboardCalculation.findUnique({
      where: { key: "global_pipeline_stats" },
    });

    if (pipelineRecord && pipelineRecord.data) {
      const cache = pipelineRecord.data as unknown as GlobalPipelineCache;
      const sheet = cache.perSheet?.[sheetId];
      if (sheet && cache.tally) {
        for (const [st, cnt] of Object.entries(sheet.tally)) {
          cache.tally[st] = Math.max(0, (cache.tally[st] || 0) - cnt);
          if (cache.tally[st] === 0) delete cache.tally[st];
        }
        cache.total = Math.max(0, (cache.total || 0) - sheet.total);
        delete cache.perSheet[sheetId];

        await db.dashboardCalculation.upsert({
          where: { key: "global_pipeline_stats" },
          create: { key: "global_pipeline_stats", data: cache as any },
          update: { data: cache as any },
        });

        if (sheet.projectId) {
          const progressRecord = await db.dashboardCalculation.findUnique({
            where: { key: "active_project_progress" },
          });
          if (progressRecord && progressRecord.data) {
            const pCache = progressRecord.data as unknown as ActiveProjectProgressCache;
            if (pCache.projects && pCache.projects[sheet.projectId]) {
              delete pCache.projects[sheet.projectId];
              await db.dashboardCalculation.upsert({
                where: { key: "active_project_progress" },
                create: { key: "active_project_progress", data: pCache as any },
                update: { data: pCache as any },
              });
            }
          }
        }
      }
    }
  } catch (err) {
    console.error("Error in onSheetDeletedIncremental:", err);
  }
}
