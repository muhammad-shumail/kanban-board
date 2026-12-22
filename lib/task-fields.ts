import type { Task } from "@/lib/db"

export const TASK_STATUSES: readonly Task["status"][] = ["todo", "in-progress", "done"]
export const TASK_PRIORITIES: readonly Task["priority"][] = ["low", "medium", "high", "urgent"]

export const isTaskStatus = (value: unknown): value is Task["status"] =>
  TASK_STATUSES.includes(value as Task["status"])

export const isTaskPriority = (value: unknown): value is Task["priority"] =>
  TASK_PRIORITIES.includes(value as Task["priority"])
