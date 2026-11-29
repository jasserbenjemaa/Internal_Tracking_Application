import * as React from "react";
import { Skeleton } from "@/components/ui/skeleton";

export function SheetSkeleton() {
  return (
    <div className="flex flex-col h-svh bg-background select-none">
      {/* Top Sheet Toolbar */}
      <div className="border-b border-border/60 bg-muted/20 px-3 py-2 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <Skeleton className="h-7 w-48 rounded" />
          <Skeleton className="h-7 w-20 rounded" />
        </div>
        <div className="flex items-center gap-2">
          <Skeleton className="h-6 w-24 rounded-full" />
          <Skeleton className="h-7 w-16 rounded" />
        </div>
      </div>

      {/* Main Grid Placeholder */}
      <div className="flex-1 min-h-0 flex flex-col overflow-hidden bg-card">
        {/* Grid Header Row */}
        <div className="flex border-b border-border/60 bg-muted/40 text-xs font-medium text-muted-foreground">
          <div className="w-12 h-8 border-r border-border/60 flex items-center justify-center shrink-0">
            <Skeleton className="h-3 w-4" />
          </div>
          {[
            { name: "Function Name", w: "w-44" },
            { name: "LLR ID", w: "w-28" },
            { name: "Status", w: "w-32" },
            { name: "Author LLR", w: "w-36" },
            { name: "Author LLT", w: "w-36" },
            { name: "Estimation", w: "w-24" },
            { name: "Complexity", w: "w-24" },
            { name: "ITS", w: "w-28" },
            { name: "IQA", w: "w-28" },
          ].map((col, idx) => (
            <div
              key={idx}
              className={`${col.w} h-8 px-3 border-r border-border/60 flex items-center shrink-0`}
            >
              <Skeleton className="h-3 w-20" />
            </div>
          ))}
          <div className="flex-1 h-8" />
        </div>

        {/* Grid Body Rows */}
        <div className="flex-1 divide-y divide-border/40 overflow-hidden">
          {Array.from({ length: 18 }).map((_, r) => (
            <div key={r} className="flex h-8 items-center text-xs">
              <div className="w-12 h-full border-r border-border/60 bg-muted/20 flex items-center justify-center shrink-0 text-muted-foreground font-mono text-[10px]">
                {r + 1}
              </div>
              <div className="w-44 h-full px-3 border-r border-border/60 flex items-center shrink-0">
                <Skeleton className="h-3.5 w-28" />
              </div>
              <div className="w-28 h-full px-3 border-r border-border/60 flex items-center shrink-0">
                <Skeleton className="h-3.5 w-16" />
              </div>
              <div className="w-32 h-full px-3 border-r border-border/60 flex items-center shrink-0">
                <Skeleton className="h-5 w-24 rounded-full" />
              </div>
              <div className="w-36 h-full px-3 border-r border-border/60 flex items-center shrink-0">
                <Skeleton className="h-3.5 w-24" />
              </div>
              <div className="w-36 h-full px-3 border-r border-border/60 flex items-center shrink-0">
                <Skeleton className="h-3.5 w-24" />
              </div>
              <div className="w-24 h-full px-3 border-r border-border/60 flex items-center shrink-0">
                <Skeleton className="h-3.5 w-12" />
              </div>
              <div className="w-24 h-full px-3 border-r border-border/60 flex items-center shrink-0">
                <Skeleton className="h-3.5 w-8" />
              </div>
              <div className="w-28 h-full px-3 border-r border-border/60 flex items-center shrink-0">
                <Skeleton className="h-3.5 w-16" />
              </div>
              <div className="w-28 h-full px-3 border-r border-border/60 flex items-center shrink-0">
                <Skeleton className="h-3.5 w-16" />
              </div>
              <div className="flex-1 h-full" />
            </div>
          ))}
        </div>
      </div>

      {/* Bottom Sheet Tabs Bar */}
      <div className="flex items-center gap-1 border-t border-border/60 bg-muted/40 px-2 py-1 shrink-0">
        <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-t-md text-xs border border-border/60 bg-background font-medium text-foreground">
          <Skeleton className="h-3.5 w-20" />
        </div>
        <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-t-md text-xs border border-transparent bg-muted/60 text-muted-foreground">
          <Skeleton className="h-3.5 w-20" />
        </div>
        <Skeleton className="h-6 w-6 rounded ml-1" />
      </div>
    </div>
  );
}
