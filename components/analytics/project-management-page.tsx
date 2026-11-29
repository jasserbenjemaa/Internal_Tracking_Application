import { Suspense } from "react";
import ProjectStatusSection from "@/components/analytics/project-status-section";
import ProjectProgressSection from "@/components/analytics/project-progress-section";
import TaskDeliveryTrendSection from "@/components/analytics/task-delivery-trend-section";
import {
  ProjectStatusSkeleton,
  ProjectProgressSkeleton,
  TaskDeliveryTrendSkeleton,
} from "@/components/analytics/skeletons";

export default function ProjectManagementDashboard() {
  return (
    <div className="h-full min-h-screen overflow-y-auto bg-muted/30">
      <div className="mx-auto max-w-7xl space-y-6 p-6 pb-12 lg:p-8">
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
      </div>
    </div>
  );
}
