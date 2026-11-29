import { notFound } from "next/navigation";
import { UsersView } from "@/components/users-view";
import { getProjects, getUserOptions, getUsers } from "@/lib/dal";
import { Suspense } from "react";
import { TableSkeleton } from "@/components/table-skeleton";

interface ProjectUsersPageProps {
  params: Promise<{ projectId: string }>;
}

async function ProjectUsersContent({ projectId }: { projectId: string }) {
  const [users, projects, userOptions] = await Promise.all([
    getUsers(),
    getProjects(),
    getUserOptions(),
  ]);

  const project = projects.find((p) => p.id === projectId);
  if (!project) {
    notFound();
  }

  const visibleUsers = users.filter((user) => user.role !== "UNIT_MANAGER");

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-y-1">
        <h1 className="text-2xl font-semibold">{project.name}</h1>
        <p className="text-sm text-muted-foreground">
          Browse, search, and manage the people on this project.
        </p>
      </div>
      <UsersView
        users={visibleUsers}
        projects={projects}
        userOptions={userOptions}
        fixedProject={project}
      />
    </div>
  );
}

export default async function ProjectUsersPage({
  params,
}: ProjectUsersPageProps) {
  const { projectId } = await params;

  return (
    <main>
      <div className="flex-1 p-6">
        <Suspense fallback={<TableSkeleton columns={5} rows={8} hasTabs={true} />}>
          <ProjectUsersContent projectId={projectId} />
        </Suspense>
      </div>
    </main>
  );
}
