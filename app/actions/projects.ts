"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import type { ProjectStatus } from "@/features/projects-columns";
import { createSheetsForProject, renameSheetForProject } from "./sheet";
import {
  getCachedGlobalPipelineStats,
  getCachedActiveProjectProgress,
  getCachedProjectStatusOverview,
  getCachedProjectStatusCounts,
  getCachedProjectStatusHealth,
  onProjectCreatedIncremental,
  onProjectUpdatedIncremental,
  onProjectDeletedIncremental,
} from "@/lib/dashboard-metrics";
import { withIdempotency } from "@/lib/idempotency";
import { recordAuditEvent } from "@/lib/audit";
import { measureLatency } from "@/lib/telemetry";

// Update this if the projects table lives at a different route.
const PROJECTS_PATH = "/projects";
const SHEETS_PATH = "/sheets";
const ITS_PATH = "/its";
const IQA_PATH = "/iqa";

// LIST (lightweight - for populating selects/dropdowns, e.g. the Project
// field in the user form dialog). Returns just id/name, sorted by name.
export async function getProjectOptions() {
  try {
    const projects = await db.project.findMany({
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    });
    return { success: true, projects } as const;
  } catch (error) {
    console.error("Failed to fetch project options", error);
    return { success: false, error: "Failed to fetch projects." } as const;
  }
}

export type ProjectDelivery = {
  id: string;
  name: string;
  deliveryDate: Date;
  status: ProjectStatus;
};

// For the calendar KPI widget — only projects that actually have a
// delivery date set are relevant here. Pulls status too so the calendar
// can color-code the same way project-status.tsx does (on track / at
// risk / delayed / completed).
export async function getProjectDeliveries(): Promise<
  | { success: true; projects: ProjectDelivery[] }
  | { success: false; error: string }
> {
  try {
    const projects = await db.project.findMany({
      where: { deliveryDate: { not: null } },
      select: { id: true, name: true, deliveryDate: true, status: true },
      orderBy: { deliveryDate: "asc" },
    });
    return {
      success: true,
      // deliveryDate is guaranteed non-null by the where clause above
      projects: projects as ProjectDelivery[],
    };
  } catch (error) {
    console.error("Failed to fetch project delivery dates", error);
    return {
      success: false,
      error: "Failed to fetch project delivery dates.",
    };
  }
}

export type ProjectStatusStat = {
  status: ProjectStatus;
  count: number;
};

// Header KPI widget ("Project management analytics"): count of projects
// per status. Pulled directly from saved calculations for maximum speed.
export async function getProjectStatusOverview(): Promise<
  | { success: true; stats: ProjectStatusStat[] }
  | { success: false; error: string }
> {
  try {
    return await getCachedProjectStatusOverview();
  } catch (error) {
    console.error("Failed to fetch project status overview", error);
    return {
      success: false,
      error: "Failed to fetch project status overview.",
    };
  }
}

export type ProjectProgressItem = {
  id: string;
  name: string;
  value: number; // 0-100, % of the project's sheet rows marked "Delivered"
};

// The sheet's status column is keyed "statusLLTDate" (see sheet.ts /
// project-progress row shape) even though it holds a pipeline-stage
// string, not a date — that's the column's actual id in Sheet.columns/rows.
const DELIVERY_STATUS_COLUMN_ID = "statusLLTDate";
const DELIVERED_VALUE = "Delivered";

// Shared with getActiveProjectProgress below: % of a single project's
// Progress-sheet rows whose delivery-status column is "Delivered". This
// isn't a stored column on Project - it's derived from the sheet's row
// data - so createProject/updateProject call this to attach a `progress`
// figure onto the object they return, since the `Project` type
// (features/projects-columns.tsx) requires one. Returns 0 when there's no
// Progress sheet yet, or it has no rows.
async function computeProjectProgress(projectId: string): Promise<number> {
  const sheet = await db.sheet.findFirst({
    where: { projectId, kind: "PROGRESS" },
    select: { rows: true },
  });

  if (!sheet || !Array.isArray(sheet.rows) || sheet.rows.length === 0) {
    return 0;
  }

  const rows = sheet.rows as Record<string, string>[];
  const delivered = rows.filter(
    (r) => r[DELIVERY_STATUS_COLUMN_ID] === DELIVERED_VALUE,
  ).length;
  return Math.round((delivered / rows.length) * 100);
}

// "Project progress" widget: % of a project's sheet rows whose status
// column is "Delivered", for each ACTIVE project.
// Pulled from saved calculations; incrementally updated on changes.
export async function getActiveProjectProgress(): Promise<
  | { success: true; projects: ProjectProgressItem[] }
  | { success: false; error: string }
> {
  try {
    return await getCachedActiveProjectProgress();
  } catch (error) {
    console.error("Failed to fetch active project progress", error);
    return {
      success: false,
      error: "Failed to fetch active project progress.",
    };
  }
}

export type ProjectHealth = "ON_TRACK" | "AT_RISK" | "DELAYED" | "COMPLETED";

export type ProjectHealthCount = {
  health: ProjectHealth;
  count: number;
};

// How many days out from its delivery date a project counts as "at risk"
// rather than comfortably "on track".
const AT_RISK_WINDOW_DAYS = 14;

// Derives a project's health from status + deliveryDate. The schema has
// no explicit "at risk"/"delayed" field, so this is a rule, not stored
// data:
//   - COMPLETED status                              -> Completed
//   - not completed, deliveryDate already passed     -> Delayed
//   - not completed, ON_HOLD OR due within
//     AT_RISK_WINDOW_DAYS                            -> At risk
//   - everything else (incl. no deliveryDate set)    -> On track
// Same logic the calendar widget uses for its dot colors, kept in sync
// so the two widgets never disagree about a given project.
function deriveProjectHealth(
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

// "Project status" donut: every project bucketed into On track / At risk
// / Delayed / Completed. Pulled directly from saved calculations.
export async function getProjectStatusHealth(): Promise<
  | { success: true; total: number; counts: ProjectHealthCount[] }
  | { success: false; error: string }
> {
  try {
    return await getCachedProjectStatusHealth();
  } catch (error) {
    console.error("Failed to fetch project status health", error);
    return {
      success: false,
      error: "Failed to fetch project status health.",
    };
  }
}

export type ProjectStatusCount = {
  status: ProjectStatus;
  count: number;
};

// "Project management analytics" header widget: count of projects per
// literal enum status (PLANNED / ACTIVE / ON_HOLD / COMPLETED).
// Pulled directly from saved calculations.
export async function getProjectStatusCounts(): Promise<
  | { success: true; total: number; counts: ProjectStatusCount[] }
  | { success: false; error: string }
> {
  try {
    return await getCachedProjectStatusCounts();
  } catch (error) {
    console.error("Failed to fetch project status counts", error);
    return {
      success: false,
      error: "Failed to fetch project status counts.",
    };
  }
}

// CREATE (Supports idempotency key to prevent accidental duplicate creations - DDIA Ch 13)
export async function createProject(
  input: {
    name: string;
    status: ProjectStatus;
    deliveryDate?: Date | null;
  },
  idempotencyKey?: string,
) {
  const name = input.name.trim();
  if (!name) {
    return { success: false, error: "Project name is required." } as const;
  }

  try {
    return await measureLatency("project:create", async () => {
      return await withIdempotency(
        {
          key: idempotencyKey,
          action: "project:create",
        },
        async () => {
          const project = await db.project.create({
            data: {
              name,
              status: input.status,
              deliveryDate: input.deliveryDate ?? null,
            },
          });

          // DDIA Chapter 12 & 13: Append-Only Audit Event
          await recordAuditEvent({
            entityType: "PROJECT",
            entityId: project.id,
            action: "CREATE",
            payload: { name: project.name, status: project.status },
          });

          // Incrementally update saved dashboard calculations with the new project
          await onProjectCreatedIncremental(project);

          // Every project gets exactly one sheet of each kind: a Progress
          // sheet ("FiAv-{project name}"), an ITS sheet
          // ("FiAv-{project name} — ITS"), and an IQA sheet
          // ("FiAv-{project name} — IQA").
          try {
            await createSheetsForProject(project.id, project.name);
          } catch (sheetError) {
            console.error("Project created but sheet creation failed", sheetError);
          }

          revalidatePath(PROJECTS_PATH);
          revalidatePath(SHEETS_PATH);
          revalidatePath(ITS_PATH);
          revalidatePath(IQA_PATH);

          return {
            success: true,
            project: {
              ...project,
              deliveryDate: project.deliveryDate
                ? project.deliveryDate.toISOString()
                : null,
              createdAt: project.createdAt.toISOString(),
              updatedAt: project.updatedAt.toISOString(),
              progress: 0,
            },
          } as const;
        },
      );
    });
  } catch (error) {
    console.error("Failed to create project", error);
    return { success: false, error: "Failed to create project." } as const;
  }
}

// UPDATE
export async function updateProject(
  id: string,
  input: { name: string; status: ProjectStatus; deliveryDate?: Date | null },
) {
  const name = input.name.trim();
  if (!name) {
    return { success: false, error: "Project name is required." } as const;
  }

  try {
    const oldProject = await db.project.findUnique({
      where: { id },
      select: { id: true, name: true, status: true, deliveryDate: true },
    });

    const project = await db.project.update({
      where: { id },
      data: {
        name,
        status: input.status,
        deliveryDate: input.deliveryDate ?? null,
      },
    });

    // Incrementally adjust saved dashboard calculations
    if (oldProject) {
      await onProjectUpdatedIncremental(oldProject, project);
    }

    // Keep all three sheet tabs ("FiAv-{name}", "FiAv-{name} — ITS", and
    // "FiAv-{name} — IQA") in sync with the project.
    await renameSheetForProject(id, project.name);

    // Editing name/status/date doesn't touch the sheet, but recomputing
    // here (rather than trusting a client-supplied value) keeps this in
    // sync with whatever the sheet actually looks like right now.
    const progress = await computeProjectProgress(project.id);

    revalidatePath(PROJECTS_PATH);
    revalidatePath(SHEETS_PATH);
    revalidatePath(ITS_PATH);
    revalidatePath(IQA_PATH);
    return {
      success: true,
      project: {
        ...project,
        deliveryDate: project.deliveryDate
          ? project.deliveryDate.toISOString()
          : null,
        createdAt: project.createdAt.toISOString(),
        updatedAt: project.updatedAt.toISOString(),
        progress,
      },
    } as const;
  } catch (error) {
    console.error("Failed to update project", error);
    return { success: false, error: "Failed to update project." } as const;
  }
}

export async function deleteProject(id: string) {
  try {
    // Incrementally remove project from saved calculations
    await onProjectDeletedIncremental(id);

    // Sheet.projectId is a nullable FK with onDelete: SetNull, so this
    // detaches (does not delete) all three of the project's sheets —
    // Progress, ITS, and IQA. Each becomes deletable afterwards via
    // deleteSheet() in app/actions/sheet.ts.
    await db.project.delete({ where: { id } });
    revalidatePath(PROJECTS_PATH);
    revalidatePath(SHEETS_PATH);
    revalidatePath(ITS_PATH);
    revalidatePath(IQA_PATH);
    return { success: true } as const;
  } catch (error) {
    console.error("Failed to delete project", error);
    return {
      success: false,
      error:
        "Failed to delete project. Make sure the cascade-delete migration has been applied.",
    } as const;
  }
}

export async function getGlobalPipelineStats(): Promise<
  | { success: true; total: number; stats: { label: string; count: number }[] }
  | { success: false; error: string }
> {
  try {
    return await getCachedGlobalPipelineStats();
  } catch (error) {
    console.error("Failed to fetch global pipeline stats", error);
    return { success: false, error: "Failed to fetch global pipeline stats." };
  }
}
