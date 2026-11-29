import * as React from "react";
import { Skeleton } from "@/components/ui/skeleton";

interface TableSkeletonProps {
  columns?: number;
  rows?: number;
  hasSearch?: boolean;
  hasAction?: boolean;
  hasTabs?: boolean;
}

export function TableSkeleton({
  columns = 5,
  rows = 7,
  hasSearch = true,
  hasAction = true,
  hasTabs = false,
}: TableSkeletonProps) {
  return (
    <div className="flex-1 w-full border border-border/60 rounded-lg overflow-hidden bg-card shadow-sm">
      <div className="h-full flex flex-col p-4 space-y-4">
        {hasTabs && (
          <div className="flex gap-2 pb-2">
            {[1, 2, 3, 4, 5].map((t) => (
              <Skeleton key={t} className="h-8 w-20 rounded-md" />
            ))}
          </div>
        )}

        {(hasSearch || hasAction) && (
          <div className="flex flex-col gap-y-2 lg:flex-row justify-between items-center">
            {hasSearch ? (
              <div className="flex items-center gap-2 w-full lg:w-auto">
                <Skeleton className="h-8 w-full lg:w-64 rounded-md" />
                <Skeleton className="h-8 w-32 rounded-md hidden sm:block" />
              </div>
            ) : (
              <div />
            )}
            {hasAction && <Skeleton className="h-8 w-full lg:w-24 rounded-md" />}
          </div>
        )}

        <div className="rounded-md border border-border/60 overflow-hidden">
          <div className="bg-muted/40 p-3 border-b border-border/60 flex items-center justify-between gap-4">
            {Array.from({ length: columns }).map((_, i) => (
              <Skeleton
                key={i}
                className={`h-4 ${
                  i === 0
                    ? "w-32"
                    : i === columns - 1
                    ? "w-16"
                    : "w-24 hidden sm:block"
                }`}
              />
            ))}
          </div>
          <div className="divide-y divide-border/60">
            {Array.from({ length: rows }).map((_, r) => (
              <div
                key={r}
                className="p-3.5 flex items-center justify-between gap-4"
              >
                <div className="flex items-center gap-2.5 w-32">
                  <Skeleton className="h-4 w-4 rounded" />
                  <Skeleton className="h-4 w-24" />
                </div>
                {Array.from({ length: columns - 2 }).map((_, c) => (
                  <Skeleton
                    key={c}
                    className="h-4 w-20 hidden sm:block"
                  />
                ))}
                <Skeleton className="h-6 w-16 rounded-full" />
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-between gap-2 pt-2 px-1 text-sm text-muted-foreground">
          <Skeleton className="h-4 w-44" />
          <div className="flex items-center gap-1">
            <Skeleton className="h-8 w-8 rounded-md" />
            <Skeleton className="h-8 w-8 rounded-md" />
            <Skeleton className="h-8 w-8 rounded-md" />
            <Skeleton className="h-8 w-8 rounded-md" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function PageHeaderSkeleton({ title = "Loading...", description }: { title?: string; description?: string }) {
  return (
    <div className="flex flex-col gap-y-1">
      <Skeleton className="h-8 w-40" />
      <Skeleton className="h-4 w-72" />
    </div>
  );
}
