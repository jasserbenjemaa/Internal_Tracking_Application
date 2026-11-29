"use client";

import * as React from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { getActiveProjectProgress } from "@/app/actions/projects";

type ProjectProgress = {
  id: string;
  name: string;
  value: number;
};

const PAGE_SIZE = 4;

function RowSkeleton() {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between text-sm">
        <span className="h-4 w-32 animate-pulse rounded bg-muted" />
        <span className="h-4 w-8 animate-pulse rounded bg-muted" />
      </div>
      <div className="h-2 w-full animate-pulse rounded-full bg-muted" />
    </div>
  );
}

export default function ProjectProgress({
  initialProjects,
  initialError,
}: {
  initialProjects?: ProjectProgress[];
  initialError?: string | null;
} = {}) {
  const [projects, setProjects] = React.useState<ProjectProgress[] | null>(
    initialProjects ?? null,
  );
  const [error, setError] = React.useState<string | null>(initialError ?? null);
  const [page, setPage] = React.useState(1);

  React.useEffect(() => {
    if (initialProjects) return;
    let cancelled = false;

    getActiveProjectProgress()
      .then((result) => {
        if (cancelled) return;
        if (result.success) {
          setProjects(result.projects);
        } else {
          setError(result.error);
        }
      })
      .catch(() => {
        if (!cancelled) setError("Failed to load project progress.");
      });

    return () => {
      cancelled = true;
    };
  }, [initialProjects]);

  const totalCount = projects?.length ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));

  // Reset to valid page if projects array changes
  React.useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [totalPages, page]);

  const paginatedProjects = React.useMemo(() => {
    if (!projects) return [];
    const start = (page - 1) * PAGE_SIZE;
    return projects.slice(start, start + PAGE_SIZE);
  }, [projects, page]);

  return (
    <Card className="h-full rounded-2xl border-border/60 shadow-sm flex flex-col justify-between">
      <div>
        <CardHeader className="pb-2">
          <CardTitle className="text-base font-semibold">
            Project progress
          </CardTitle>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Completion across {totalCount} active project{totalCount === 1 ? "" : "s"}
          </p>
        </CardHeader>
        <CardContent className="flex flex-col gap-5 pt-2">
          {error && <p className="text-sm text-destructive">{error}</p>}
          {!error && !projects && (
            <>
              <RowSkeleton />
              <RowSkeleton />
              <RowSkeleton />
              <RowSkeleton />
            </>
          )}
          {!error && projects && projects.length === 0 && (
            <p className="text-sm text-muted-foreground">
              No active projects with tasks yet.
            </p>
          )}
          {!error &&
            paginatedProjects.map((p) => (
              <div key={p.id} className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium truncate mr-2" title={p.name}>
                    {p.name}
                  </span>
                  <span className="text-muted-foreground font-mono text-xs">
                    {p.value}%
                  </span>
                </div>
                <Progress value={p.value} className="h-2" />
              </div>
            ))}
        </CardContent>
      </div>

      {totalCount > PAGE_SIZE && (
        <div className="border-t border-border/60 px-6 py-3 flex items-center justify-between text-xs text-muted-foreground">
          <span>
            {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, totalCount)} of {totalCount}
          </span>
          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              size="icon"
              className="h-7 w-7"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
              title="Previous page"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </Button>
            <span className="px-2 font-medium text-foreground">
              {page} / {totalPages}
            </span>
            <Button
              variant="outline"
              size="icon"
              className="h-7 w-7"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages}
              title="Next page"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      )}
    </Card>
  );
}
