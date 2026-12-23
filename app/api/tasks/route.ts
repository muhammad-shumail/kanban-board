import { type NextRequest, NextResponse } from "next/server"
import { getTasks, createTask } from "@/lib/db"
import { apiError } from "@/lib/api-error"
import { InputError, parsePage, parseTaskFields, readJson } from "@/lib/task-input"
import { isTaskStatus } from "@/lib/task-fields"

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const status = searchParams.get("status")
    if (status && !isTaskStatus(status)) throw new InputError("Invalid status")
    const limit = parsePage(searchParams.get("limit"), 50, 1, 200)
    const offset = parsePage(searchParams.get("offset"), 0, 0, 1_000_000)

    return NextResponse.json(await getTasks(status || undefined, limit, offset))
  } catch (error) {
    return apiError("Failed to fetch tasks", error)
  }
}

export async function POST(request: NextRequest) {
  try {
    const fields = parseTaskFields(await readJson(request))
    if (!fields.title) throw new InputError("Title is required")

    const [task] = await createTask({
      title: fields.title,
      description: fields.description ?? null,
      status: fields.status ?? "todo",
      priority: fields.priority ?? "medium",
      assignee: fields.assignee ?? null,
      due_date: fields.due_date ?? null,
      board_id: 1,
      user_id: 1,
      position: 0, // calculated in createTask
    })
    return NextResponse.json(task, { status: 201 })
  } catch (error) {
    return apiError("Failed to create task", error)
  }
}
