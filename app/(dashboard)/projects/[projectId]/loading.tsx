import { TableSkeleton } from "@/components/table-skeleton";

export default function ProjectUsersLoading() {
  return <TableSkeleton columns={5} rows={8} hasTabs={true} />;
}
