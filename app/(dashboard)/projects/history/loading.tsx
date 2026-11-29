import { TableSkeleton } from "@/components/table-skeleton";

export default function HistoryLoading() {
  return <TableSkeleton columns={6} rows={8} hasTabs={true} />;
}
