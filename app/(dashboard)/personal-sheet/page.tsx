import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getAuthUser } from "@/app/actions/auth";
import { getTasksForCurrentUser } from "@/app/actions/tasks";
import TaskBoard from "@/features/components/task-board";
import { TaskBoardSkeleton } from "@/components/task-board-skeleton";

async function TasksLoader() {
  let tasks: Awaited<ReturnType<typeof getTasksForCurrentUser>> = [];
  try {
    tasks = await getTasksForCurrentUser();
  } catch (error) {
    console.error("Failed to load tasks for current user", error);
  }
  return <TaskBoard tasks={tasks} />;
}

export default async function TasksPage() {
  const authUser = await getAuthUser();
  if (!authUser) redirect("/sign-in");

  return (
    <Suspense fallback={<TaskBoardSkeleton />}>
      <TasksLoader />
    </Suspense>
  );
}
