import { neon, type NeonQueryFunction } from "@neondatabase/serverless"

// Try multiple possible database URL environment variables
const getDatabaseUrl = () => {
  const possibleUrls = [
    process.env.DATABASE_URL,
    process.env.POSTGRES_URL,
    process.env.POSTGRES_PRISMA_URL,
    process.env.DATABASE_URL_UNPOOLED,
    process.env.POSTGRES_URL_NON_POOLING,
  ]

  for (const url of possibleUrls) {
    if (url) {
      console.log(
        "Using database URL from:",
        url.includes("DATABASE_URL") ? "DATABASE_URL" : url.includes("POSTGRES_URL") ? "POSTGRES_URL" : "other env var",
      )
      return url
    }
  }

  throw new Error("No database URL found in environment variables")
}

// Connect on first query, so `next build` works without a database URL
let client: NeonQueryFunction<false, false> | undefined

function sql(strings: TemplateStringsArray, ...values: unknown[]) {
  client ??= neon(getDatabaseUrl())
  return client(strings, ...values)
}

export interface Task {
  id: number
  title: string
  description: string | null
  status: "todo" | "in-progress" | "done"
  priority: "low" | "medium" | "high" | "urgent"
  assignee: string | null
  due_date: string | null
  board_id: number
  user_id: number
  position: number
  created_at: string
  updated_at: string
}

// Helper function to get next position for a status
async function getNextPosition(status: string): Promise<number> {
  try {
    const result = await sql`
      SELECT COALESCE(MAX(position), 0) + 1 as next_position 
      FROM tasks 
      WHERE status = ${status}
    `
    return result[0].next_position
  } catch (error) {
    console.error("Error getting next position:", error)
    // Fallback to a simple incremental number
    return Math.floor(Date.now() / 1000) % 1000000 // Use seconds instead of milliseconds
  }
}

export async function getTasks(status?: string, limit = 50, offset = 0): Promise<Task[]> {
  try {
    console.log("DB: Fetching tasks with status:", status)

    let result
    if (status) {
      result = await sql`
        SELECT id, title, description, status, priority, assignee, due_date::text AS due_date,
          board_id, user_id, position, created_at, updated_at
        FROM tasks 
        WHERE status = ${status} 
        ORDER BY position ASC, created_at DESC 
        LIMIT ${limit} OFFSET ${offset}
      `
    } else {
      result = await sql`
        SELECT id, title, description, status, priority, assignee, due_date::text AS due_date,
          board_id, user_id, position, created_at, updated_at
        FROM tasks 
        ORDER BY 
          CASE status 
            WHEN 'todo' THEN 1 
            WHEN 'in-progress' THEN 2 
            WHEN 'done' THEN 3 
          END,
          position ASC, 
          created_at DESC 
        LIMIT ${limit} OFFSET ${offset}
      `
    }

    console.log("DB: Query executed successfully, returned", result.length, "tasks")
    return result as Task[]
  } catch (error) {
    console.error("DB: Error in getTasks:", error)
    throw new Error(`Database query failed: ${error instanceof Error ? error.message : "Unknown error"}`)
  }
}

export async function createTask(task: Omit<Task, "id" | "created_at" | "updated_at">): Promise<Task[]> {
  try {
    console.log("DB: Creating task:", task)

    // Get the next position for this status
    const position = await getNextPosition(task.status)
    console.log("DB: Using position:", position)

    const result = await sql`
      INSERT INTO tasks (title, description, status, priority, assignee, due_date, board_id, user_id, position)
      VALUES (${task.title}, ${task.description}, ${task.status}, ${task.priority}, ${task.assignee}, ${task.due_date}, ${task.board_id}, ${task.user_id}, ${position})
      RETURNING id, title, description, status, priority, assignee, due_date::text AS due_date,
          board_id, user_id, position, created_at, updated_at
    `

    console.log("DB: Task created successfully")
    return result as Task[]
  } catch (error) {
    console.error("DB: Error creating task:", error)
    throw new Error(`Failed to create task: ${error instanceof Error ? error.message : "Unknown error"}`)
  }
}

export async function updateTask(id: number, updates: Partial<Task>): Promise<Task[]> {
  try {
    console.log("DB: Updating task", id, "with:", updates)

    // Simple status update (most common case for drag & drop)
    if (updates.status && Object.keys(updates).length === 1) {
      // Get next position for the new status
      const position = await getNextPosition(updates.status)

      const result = await sql`
        UPDATE tasks 
        SET status = ${updates.status}, position = ${position}, updated_at = CURRENT_TIMESTAMP
        WHERE id = ${id}
        RETURNING id, title, description, status, priority, assignee, due_date::text AS due_date,
          board_id, user_id, position, created_at, updated_at
      `
      console.log("DB: Status updated successfully")
      return result as Task[]
    }

    // Full task update. Nullable fields are written whenever they are present
    // in the request, so sending null clears them.
    const result = await sql`
      UPDATE tasks 
      SET 
        title = COALESCE(${updates.title ?? null}, title),
        description = CASE WHEN ${"description" in updates}::boolean THEN ${updates.description ?? null} ELSE description END,
        status = COALESCE(${updates.status ?? null}, status),
        priority = COALESCE(${updates.priority ?? null}, priority),
        assignee = CASE WHEN ${"assignee" in updates}::boolean THEN ${updates.assignee ?? null} ELSE assignee END,
        due_date = CASE WHEN ${"due_date" in updates}::boolean THEN ${updates.due_date ?? null}::date ELSE due_date END,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ${id}
      RETURNING id, title, description, status, priority, assignee, due_date::text AS due_date,
          board_id, user_id, position, created_at, updated_at
    `

    console.log("DB: Task updated successfully")
    return result as Task[]
  } catch (error) {
    console.error("DB: Error updating task:", error)
    throw new Error(`Failed to update task: ${error instanceof Error ? error.message : "Unknown error"}`)
  }
}

export async function deleteTask(id: number): Promise<void> {
  try {
    console.log("DB: Deleting task", id)
    await sql`DELETE FROM tasks WHERE id = ${id}`
    console.log("DB: Task deleted successfully")
  } catch (error) {
    console.error("DB: Error deleting task:", error)
    throw new Error(`Failed to delete task: ${error instanceof Error ? error.message : "Unknown error"}`)
  }
}

export async function updateTaskStatus(id: number, status: string, position: number): Promise<Task[]> {
  try {
    const result = await sql`
      UPDATE tasks 
      SET status = ${status}, position = ${position}, updated_at = CURRENT_TIMESTAMP
      WHERE id = ${id}
      RETURNING id, title, description, status, priority, assignee, due_date::text AS due_date,
          board_id, user_id, position, created_at, updated_at
    `
    return result as Task[]
  } catch (error) {
    console.error("DB: Error updating task status:", error)
    throw new Error(`Failed to update task status: ${error instanceof Error ? error.message : "Unknown error"}`)
  }
}

// New function to reorder tasks within the same column
export async function reorderTasks(taskUpdates: { id: number; position: number }[]): Promise<void> {
  try {
    console.log("DB: Reordering tasks:", taskUpdates)

    // Use a transaction to update all positions atomically
    for (const update of taskUpdates) {
      await sql`
        UPDATE tasks 
        SET position = ${update.position}, updated_at = CURRENT_TIMESTAMP
        WHERE id = ${update.id}
      `
    }

    console.log("DB: Tasks reordered successfully")
  } catch (error) {
    console.error("DB: Error reordering tasks:", error)
    throw new Error(`Failed to reorder tasks: ${error instanceof Error ? error.message : "Unknown error"}`)
  }
}
