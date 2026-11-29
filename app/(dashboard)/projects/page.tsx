import { Suspense } from "react";
import { ProjectsView } from "@/components/projects-view";
import { getCurrentUserProjects } from "@/lib/dal";
import { TableSkeleton } from "@/components/table-skeleton";

export const dynamic = "force-dynamic";

async function ProjectsTableLoader() {
  const projects = (await getCurrentUserProjects()) ?? [];
  return <ProjectsView projects={projects} />;
}

export default function ProjectsPage() {
  return (
    <main>
      <div className="flex-1 p-6 flex flex-col gap-6">
        <div className="flex flex-col gap-y-1">
          <h1 className="text-2xl font-semibold">Projects</h1>
          <p className="text-sm text-muted-foreground">
            Browse, search, and manage all your projects in one place.
          </p>
        </div>

        <Suspense fallback={<TableSkeleton columns={5} rows={7} />}>
          <ProjectsTableLoader />
        </Suspense>
      </div>
    </main>
  );
}
