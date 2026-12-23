import type { Task } from "@/lib/db"
import { isTaskPriority, isTaskStatus } from "@/lib/task-fields"

// Everything that arrives from the network is checked here before it reaches the database.

const MAX_INT = 2147483647
export const MAX_DESCRIPTION = 5000
export const MAX_ASSIGNEE = 100

export type TaskFields = Partial<
  Pick<Task, "title" | "description" | "status" | "priority" | "assignee" | "due_date">
>

export class InputError extends Error {}

export async function readJson(request: Request): Promise<Record<string, unknown>> {
  const body: unknown = await request.json().catch(() => {
    throw new InputError("Request body must be valid JSON")
  })
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new InputError("Request body must be a JSON object")
  }
  return body as Record<string, unknown>
}

export function parseId(value: string): number {
  const id = Number(value)
  if (!/^\d+$/.test(value) || id < 1 || id > MAX_INT) throw new InputError("Invalid task ID")
  return id
}

/** limit and offset are clamped rather than rejected. */
export function parsePage(value: string | null, fallback: number, min: number, max: number): number {
  const n = Number(value ?? fallback)
  return Number.isInteger(n) ? Math.min(Math.max(n, min), max) : fallback
}

function optionalText(value: unknown, name: string, max: number): string | null {
  if (value === null) return null
  if (typeof value !== "string" || value.length > max) {
    throw new InputError(`${name} must be text of at most ${max} characters`)
  }
  return value.trim() || null
}

function optionalDate(value: unknown): string | null {
  if (value === null || value === "") return null
  const valid =
    typeof value === "string" &&
    /^[1-9]\d{3}-\d{2}-\d{2}$/.test(value) &&
    !Number.isNaN(Date.parse(value)) &&
    new Date(value).toISOString().startsWith(value)
  if (!valid) throw new InputError("Due date must be a real date in YYYY-MM-DD form")
  return value as string
}

/** Returns only the fields present in the body, each validated. */
export function parseTaskFields(body: Record<string, unknown>): TaskFields {
  const fields: TaskFields = {}
  if (body.title !== undefined) {
    const title = typeof body.title === "string" ? body.title.trim() : ""
    if (!title || title.length > 255) throw new InputError("Title must be 1 to 255 characters")
    fields.title = title
  }
  if (body.description !== undefined) {
    fields.description = optionalText(body.description, "Description", MAX_DESCRIPTION)
  }
  if (body.assignee !== undefined) {
    fields.assignee = optionalText(body.assignee, "Assignee", MAX_ASSIGNEE)
  }
  if (body.due_date !== undefined) fields.due_date = optionalDate(body.due_date)
  if (body.status !== undefined) {
    if (!isTaskStatus(body.status)) throw new InputError("Invalid status")
    fields.status = body.status
  }
  if (body.priority !== undefined) {
    if (!isTaskPriority(body.priority)) throw new InputError("Invalid priority")
    fields.priority = body.priority
  }
  return fields
}

export function parseReorder(body: Record<string, unknown>): { id: number; position: number }[] {
  const updates = body.taskUpdates
  const isCount = (n: unknown) => Number.isInteger(n) && (n as number) >= 0 && (n as number) <= MAX_INT
  if (!Array.isArray(updates) || updates.length > 500) throw new InputError("Invalid task updates format")
  return updates.map((update) => {
    if (!update || !isCount(update.id) || !isCount(update.position)) {
      throw new InputError("Each task update must have a numeric id and position")
    }
    return { id: update.id, position: update.position }
  })
}
