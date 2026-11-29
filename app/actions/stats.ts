"use server";

import {
  getCachedConsultantsOverview,
  getCachedEngagementManagersOverview,
  getCachedTaskDeliveryTrend,
} from "@/lib/dashboard-metrics";

// Keep in sync with the Specialty union in features/team-columns.tsx.
export type Specialty = "HLT" | "LLR" | "LLT" | "Code Review" | "Architecture";

export type ConsultantRow = {
  id: string;
  name: string;
  specialty: Specialty;
  progression: number;
  projects: string[];
  kpi: number;
};

export type DeliveryTrendPoint = { day: string; delivered: number };

export type ManagerRow = {
  id: string;
  name: string;
  projects: string[];
  progression: number;
  completionRate: number;
};

// Powers the Consultants tab of the Team table.
// Pulled from saved calculations for instant dashboard loads.
export async function getConsultantsOverview(): Promise<ConsultantRow[]> {
  return getCachedConsultantsOverview();
}

// Powers the Task delivery trend chart.
// Pulled from saved calculations.
export async function getTaskDeliveryTrend(): Promise<DeliveryTrendPoint[]> {
  return getCachedTaskDeliveryTrend();
}

// Powers the Engagement Managers tab of the Team table.
// Pulled from saved calculations.
export async function getEngagementManagersOverview(): Promise<ManagerRow[]> {
  return getCachedEngagementManagersOverview();
}
