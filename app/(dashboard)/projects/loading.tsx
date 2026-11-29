import { TableSkeleton, PageHeaderSkeleton } from "@/components/table-skeleton";

export default function ProjectsLoading() {
  return (
    <main>
      <div className="flex-1 p-6 flex flex-col gap-6">
        <PageHeaderSkeleton />
        <TableSkeleton columns={5} rows={7} />
      </div>
    </main>
  );
}
