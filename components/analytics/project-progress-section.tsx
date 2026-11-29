import ProjectProgress from "@/components/analytics/project-progress";
import { getActiveProjectProgress } from "@/app/actions/projects";

export default async function ProjectProgressSection() {
  const result = await getActiveProjectProgress();
  return (
    <ProjectProgress
      initialProjects={result.success ? result.projects : []}
      initialError={result.success ? null : result.error}
    />
  );
}
