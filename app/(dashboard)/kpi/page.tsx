import { Suspense } from "react";
import KpiHeaderSection from "@/components/analytics/header-section";
import PipelineDonutSection from "@/components/analytics/pipeline-donut-section";
import CalendarSection from "@/components/analytics/calendar-section";
import ProjectStatusSection from "@/components/analytics/project-status-section";
import ProjectProgressSection from "@/components/analytics/project-progress-section";
import TaskDeliveryTrendSection from "@/components/analytics/task-delivery-trend-section";
import TeamSection from "@/components/analytics/team-section";
import {
  KpiHeaderSkeleton,
  PipelineDonutSkeleton,
  CalendarSkeleton,
  ProjectStatusSkeleton,
  ProjectProgressSkeleton,
  TaskDeliveryTrendSkeleton,
  TeamSectionSkeleton,
} from "@/components/analytics/skeletons";

export default function FullAnalyticsDashboard() {
  return (
    <div className="h-full min-h-screen overflow-y-auto bg-muted/30">
      <div className="mx-auto max-w-7xl space-y-6 p-6 pb-12 lg:p-8">
        <div className="flex flex-col gap-y-1">
          <h1 className="text-2xl font-semibold">KPI</h1>
          <p className="text-sm text-muted-foreground">
            Browse, search, and manage all the KPIs in one place.
          </p>
        </div>

        <Suspense fallback={<KpiHeaderSkeleton />}>
          <KpiHeaderSection />
        </Suspense>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
          <div className="lg:col-span-3">
            <Suspense fallback={<PipelineDonutSkeleton />}>
              <PipelineDonutSection />
            </Suspense>
          </div>
          <div className="lg:col-span-2">
            <Suspense fallback={<CalendarSkeleton />}>
              <CalendarSection />
            </Suspense>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Suspense fallback={<ProjectStatusSkeleton />}>
            <ProjectStatusSection />
          </Suspense>
          <Suspense fallback={<ProjectProgressSkeleton />}>
            <ProjectProgressSection />
          </Suspense>
        </div>

        <Suspense fallback={<TaskDeliveryTrendSkeleton />}>
          <TaskDeliveryTrendSection />
        </Suspense>

        <Suspense fallback={<TeamSectionSkeleton />}>
          <TeamSection />
        </Suspense>
      </div>
    </div>
  );
}
