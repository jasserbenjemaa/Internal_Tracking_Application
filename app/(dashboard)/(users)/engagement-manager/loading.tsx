import { TableSkeleton } from "@/components/table-skeleton";

export default function EngagementManagerLoading() {
  return <TableSkeleton columns={5} rows={8} hasTabs={true} />;
}
