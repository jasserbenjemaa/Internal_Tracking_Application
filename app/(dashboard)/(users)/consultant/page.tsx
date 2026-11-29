import { Suspense } from "react";
import { UsersView } from "@/components/users-view";
import { getProjects, getUserOptions, getUsers } from "@/lib/dal";
import { TableSkeleton } from "@/components/table-skeleton";

async function ConsultantsContent() {
  const [users, projects, userOptions] = await Promise.all([
    getUsers(),
    getProjects(),
    getUserOptions(),
  ]);

  const visibleUsers = users.filter((user) => user.role !== "UNIT_MANAGER");

  return (
    <UsersView
      users={visibleUsers}
      projects={projects}
      userOptions={userOptions}
      fixedRole="CONSULTANT"
      allowCreate
    />
  );
}

export default function ConsultantsPage() {
  return (
    <main>
      <div className="flex-1 p-6 flex flex-col gap-6">
        <div className="flex flex-col gap-y-1">
          <h1 className="text-2xl font-semibold">Consultants</h1>
          <p className="text-sm text-muted-foreground">
            Browse, search, and manage all the consultants in one place.
          </p>
        </div>
        <Suspense fallback={<TableSkeleton columns={6} rows={8} hasTabs={true} />}>
          <ConsultantsContent />
        </Suspense>
      </div>
    </main>
  );
}
