// The board's data and every change to it. Order in the array is the order on screen.

export const TASK_STATUSES = ["todo", "in-progress", "done"] as const
export const TASK_PRIORITIES = ["low", "medium", "high", "urgent"] as const

export type TaskStatus = (typeof TASK_STATUSES)[number]
export type TaskPriority = (typeof TASK_PRIORITIES)[number]

export interface TaskFields {
  title: string
  description: string | null
  status: TaskStatus
  priority: TaskPriority
  assignee: string | null
  due_date: string | null // local calendar day, "YYYY-MM-DD"
}

export interface Task extends TaskFields {
  id: number
}

export const LIMITS = { title: 255, description: 5000, assignee: 100 }
export const STORAGE_KEY = "kanban-board:v1"

const pad = (n: number) => String(n).padStart(2, "0")

export const toDateKey = (date: Date = new Date()) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`

export function sampleTasks(now: Date = new Date()): Task[] {
  const inDays = (n: number) => toDateKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() + n))
  const rows: [string, string, TaskStatus, TaskPriority, string, number][] = [
    ["Design landing page", "Create wireframes and mockups for the new landing page", "todo", "high", "Alice Johnson", 5],
    ["Implement user authentication", "Set up login and signup", "todo", "urgent", "Bob Smith", 2],
    ["Write API documentation", "Document all REST endpoints with examples", "todo", "medium", "Carol Davis", 10],
    ["Fix mobile responsive issues", "Address layout problems on mobile devices", "in-progress", "high", "Alice Johnson", 1],
    ["Optimize database queries", "Improve performance of slow queries", "in-progress", "medium", "Bob Smith", 7],
    ["Set up CI/CD pipeline", "Configure automated testing and deployment", "done", "medium", "Carol Davis", -3],
    ["Create user onboarding flow", "Design and implement welcome screens", "done", "low", "Alice Johnson", -6],
  ]
  return rows.map(([title, description, status, priority, assignee, days], i) => ({
    id: i + 1,
    title,
    description,
    status,
    priority,
    assignee,
    due_date: inDays(days),
  }))
}

const text = (value: unknown, max: number): value is string | null =>
  value === null || (typeof value === "string" && value.length <= max)

function isTask(value: unknown): value is Task {
  const t = value as Task
  return (
    !!t &&
    Number.isInteger(t.id) &&
    typeof t.title === "string" &&
    t.title.length > 0 &&
    t.title.length <= LIMITS.title &&
    text(t.description, LIMITS.description) &&
    text(t.assignee, LIMITS.assignee) &&
    (t.due_date === null || /^\d{4}-\d{2}-\d{2}$/.test(t.due_date)) &&
    TASK_STATUSES.includes(t.status) &&
    TASK_PRIORITIES.includes(t.priority)
  )
}

/** Stored text back into tasks. Missing or damaged data starts the demo afresh; an empty board stays empty. */
export function parseTasks(stored: string | null): Task[] {
  if (stored === null) return sampleTasks()
  try {
    const value: unknown = JSON.parse(stored)
    return Array.isArray(value) ? value.filter(isTask) : sampleTasks()
  } catch {
    return sampleTasks()
  }
}

export function addTask(tasks: Task[], fields: TaskFields): Task[] {
  const id = tasks.reduce((max, task) => Math.max(max, task.id), 0) + 1
  return [...tasks, { ...fields, id }]
}

/** A task that changes column goes to the bottom of the new one. */
export function updateTask(tasks: Task[], id: number, changes: Partial<TaskFields>): Task[] {
  const current = tasks.find((task) => task.id === id)
  if (!current) return tasks
  const next = { ...current, ...changes }
  if (next.status === current.status) return tasks.map((task) => (task.id === id ? next : task))
  return [...tasks.filter((task) => task.id !== id), next]
}

export const deleteTask = (tasks: Task[], id: number): Task[] => tasks.filter((task) => task.id !== id)

/** Moves the card at `from` to `to`, counting positions within one column. */
export function reorderColumn(tasks: Task[], status: TaskStatus, from: number, to: number): Task[] {
  const column = tasks.filter((task) => task.status === status)
  if (from < 0 || to < 0 || from >= column.length || to >= column.length) return tasks
  const [moved] = column.splice(from, 1)
  column.splice(to, 0, moved)
  return [...tasks.filter((task) => task.status !== status), ...column]
}
