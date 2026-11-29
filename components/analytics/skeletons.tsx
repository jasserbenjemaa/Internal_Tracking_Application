import * as React from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export function KpiHeaderSkeleton() {
  return (
    <Card className="rounded-2xl border-border/60 shadow-sm">
      <CardHeader className="border-b border-border/60">
        <CardTitle className="text-base font-semibold">
          Project management analytics
        </CardTitle>
      </CardHeader>
      <div className="flex flex-col divide-y divide-border/60 sm:flex-row sm:divide-x sm:divide-y-0">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="flex flex-1 items-center gap-4 px-6 py-5">
            <Skeleton className="h-9 w-9 shrink-0 rounded-full" />
            <div className="flex flex-col gap-1.5">
              <Skeleton className="h-3.5 w-16" />
              <Skeleton className="h-6 w-10" />
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}

export function PipelineDonutSkeleton() {
  return (
    <Card className="h-full rounded-2xl border-border/60 shadow-sm">
      <CardHeader className="flex-row items-center justify-between pb-2">
        <div className="space-y-1">
          <CardTitle className="text-base font-semibold">
            Pipeline overview
          </CardTitle>
          <Skeleton className="h-3.5 w-36" />
        </div>
        <Skeleton className="h-8 w-8 rounded-full" />
      </CardHeader>
      <CardContent>
        <div className="mx-auto flex aspect-square max-h-[220px] items-center justify-center">
          <div className="relative flex h-40 w-40 items-center justify-center rounded-full border-[18px] border-muted">
            <div className="flex flex-col items-center gap-1">
              <Skeleton className="h-5 w-10" />
              <Skeleton className="h-3 w-8" />
            </div>
          </div>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="flex items-center gap-1.5">
              <Skeleton className="h-2 w-2 rounded-sm" />
              <Skeleton className="h-3.5 w-20" />
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

export function CalendarSkeleton() {
  return (
    <Card className="h-full rounded-2xl border-border/60 shadow-sm">
      <CardHeader className="pb-2">
        <CardTitle className="text-base font-semibold">Calendar</CardTitle>
        <Skeleton className="mt-0.5 h-3.5 w-44" />
      </CardHeader>
      <CardContent className="flex flex-col items-center gap-3 pb-6">
        <div className="w-full rounded-lg border border-border/60 p-4 space-y-4">
          <div className="flex items-center justify-between">
            <Skeleton className="h-5 w-28" />
            <div className="flex gap-1">
              <Skeleton className="h-7 w-7 rounded-md" />
              <Skeleton className="h-7 w-7 rounded-md" />
            </div>
          </div>
          <div className="grid grid-cols-7 gap-2 text-center">
            {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
              <Skeleton key={i} className="h-4 w-full" />
            ))}
          </div>
          <div className="grid grid-cols-7 gap-2">
            {Array.from({ length: 28 }).map((_, i) => (
              <Skeleton key={i} className="h-9 w-full rounded-md" />
            ))}
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5">
          {["Active", "Delivered", "At risk", "Delayed"].map((label) => (
            <div key={label} className="flex items-center gap-1.5">
              <Skeleton className="h-2 w-2 rounded-full" />
              <Skeleton className="h-3 w-12" />
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

export function ProjectStatusSkeleton() {
  return (
    <Card className="h-full rounded-2xl border-border/60 shadow-sm">
      <CardHeader className="pb-2">
        <CardTitle className="text-base font-semibold">Project status</CardTitle>
        <Skeleton className="mt-0.5 h-3.5 w-36" />
      </CardHeader>
      <CardContent>
        <div className="mx-auto flex aspect-square max-h-[220px] items-center justify-center">
          <div className="relative flex h-40 w-40 items-center justify-center rounded-full border-[18px] border-muted">
            <div className="flex flex-col items-center gap-1">
              <Skeleton className="h-5 w-8" />
              <Skeleton className="h-3 w-12" />
            </div>
          </div>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="flex items-center gap-1.5">
              <Skeleton className="h-2 w-2 rounded-sm" />
              <Skeleton className="h-3.5 w-20" />
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

export function ProjectProgressSkeleton() {
  return (
    <Card className="h-full rounded-2xl border-border/60 shadow-sm">
      <CardHeader className="pb-2">
        <CardTitle className="text-base font-semibold">Project progress</CardTitle>
        <Skeleton className="mt-0.5 h-3.5 w-44" />
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-4 w-8" />
            </div>
            <Skeleton className="h-2 w-full rounded-full" />
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

export function TaskDeliveryTrendSkeleton() {
  return (
    <Card className="rounded-2xl border-border/60 shadow-sm">
      <CardHeader className="pb-2">
        <CardTitle className="text-base font-semibold">Task delivery trend</CardTitle>
        <Skeleton className="mt-0.5 h-3.5 w-56" />
      </CardHeader>
      <CardContent>
        <div className="h-[260px] w-full flex flex-col justify-between py-2">
          <div className="space-y-4">
            <Skeleton className="h-px w-full" />
            <Skeleton className="h-px w-full" />
            <Skeleton className="h-px w-full" />
            <Skeleton className="h-px w-full" />
          </div>
          <div className="h-32 w-full rounded-lg bg-muted/40 animate-pulse" />
          <div className="flex justify-between pt-2">
            {Array.from({ length: 7 }).map((_, i) => (
              <Skeleton key={i} className="h-3 w-8" />
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export function TeamSectionSkeleton() {
  return (
    <Card className="rounded-2xl border-border/60 shadow-sm">
      <CardHeader className="pb-2">
        <CardTitle className="text-base font-semibold">Team</CardTitle>
        <Skeleton className="mt-0.5 h-3.5 w-64" />
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between">
          <Skeleton className="h-9 w-52 rounded-lg" />
          <Skeleton className="h-9 w-60 rounded-md" />
        </div>
        <div className="rounded-lg border border-border/60 overflow-hidden">
          <div className="border-b border-border/60 bg-muted/30 p-3 flex justify-between">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-4 w-24" />
          </div>
          <div className="divide-y divide-border/60">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="p-3 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <Skeleton className="h-8 w-8 rounded-full" />
                  <Skeleton className="h-4 w-32" />
                </div>
                <Skeleton className="h-6 w-16 rounded-full" />
                <Skeleton className="h-3 w-28 rounded-full" />
                <Skeleton className="h-4 w-12" />
              </div>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export function DashboardFullSkeleton() {
  return (
    <div className="h-full min-h-screen overflow-y-auto bg-muted/30">
      <div className="mx-auto max-w-7xl space-y-6 p-6 pb-12 lg:p-8">
        <div className="flex flex-col gap-y-1">
          <Skeleton className="h-8 w-24" />
          <Skeleton className="h-4 w-72" />
        </div>
        <KpiHeaderSkeleton />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
          <div className="lg:col-span-3">
            <PipelineDonutSkeleton />
          </div>
          <div className="lg:col-span-2">
            <CalendarSkeleton />
          </div>
        </div>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <ProjectStatusSkeleton />
          <ProjectProgressSkeleton />
        </div>
        <TaskDeliveryTrendSkeleton />
        <TeamSectionSkeleton />
      </div>
    </div>
  );
}
