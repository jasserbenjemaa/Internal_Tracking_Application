import ProjectStatus from "@/components/analytics/project-status";
import { getProjectStatusHealth } from "@/app/actions/projects";

export default async function ProjectStatusSection() {
  const result = await getProjectStatusHealth();
  return (
    <ProjectStatus
      initialData={result.success ? result.counts : []}
      initialTotal={result.success ? result.total : 0}
      initialError={result.success ? null : result.error}
    />
  );
}
