import StatusOverview from "@/components/analytics/header";
import { getProjectStatusOverview } from "@/app/actions/projects";

export default async function KpiHeaderSection() {
  const result = await getProjectStatusOverview();
  return (
    <StatusOverview
      initialData={result.success ? result.stats : []}
      initialError={result.success ? null : result.error}
    />
  );
}
