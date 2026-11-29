import CalendarDemo from "@/components/analytics/calender";
import { getProjectDeliveries } from "@/app/actions/projects";

export default async function CalendarSection() {
  const result = await getProjectDeliveries();
  return (
    <CalendarDemo
      initialProjects={result.success ? result.projects : []}
      initialError={result.success ? null : result.error}
    />
  );
}
