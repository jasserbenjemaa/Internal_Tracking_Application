import * as React from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export function TaskBoardSkeleton() {
  return (
    <div className="w-full min-w-0 max-w-full flex-1 overflow-y-auto overflow-x-hidden p-6">
      <Card className="w-full min-w-0 max-w-full rounded-2xl border-border/60 shadow-sm">
        <CardHeader className="pb-2">
          <CardTitle className="text-base font-semibold">Tasks</CardTitle>
          <Skeleton className="mt-0.5 h-3.5 w-60" />
        </CardHeader>
        <CardContent className="p-5 pt-2">
          <div className="flex gap-2 mb-4">
            <Skeleton className="h-9 w-24 rounded-lg" />
            <Skeleton className="h-9 w-24 rounded-lg" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((col) => (
              <div
                key={col}
                className="bg-muted/30 rounded-xl p-3 border border-border/60 flex flex-col gap-3"
              >
                <div className="flex items-center justify-between pb-1 border-b border-border/40">
                  <Skeleton className="h-4 w-28" />
                  <Skeleton className="h-5 w-6 rounded-full" />
                </div>
                {[1, 2, 3].map((card) => (
                  <div
                    key={card}
                    className="bg-card rounded-lg p-3 border border-border/60 shadow-xs space-y-2"
                  >
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-3.5 w-3/4" />
                    <div className="flex items-center justify-between pt-2">
                      <Skeleton className="h-5 w-16 rounded" />
                      <Skeleton className="h-3 w-16" />
                    </div>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
