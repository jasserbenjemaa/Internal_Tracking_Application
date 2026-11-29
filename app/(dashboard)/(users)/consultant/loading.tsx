import { TableSkeleton } from "@/components/table-skeleton";

export default function ConsultantLoading() {
  return <TableSkeleton columns={6} rows={8} hasTabs={true} />;
}
