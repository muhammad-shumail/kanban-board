import { type NextRequest, NextResponse } from "next/server"
import { updateTask, deleteTask } from "@/lib/db"
import { apiError } from "@/lib/api-error"
import { parseId, parseTaskFields, readJson } from "@/lib/task-input"

type Context = { params: Promise<{ id: string }> }

export async function PUT(request: NextRequest, { params }: Context) {
  try {
    const id = parseId((await params).id)
    const [task] = await updateTask(id, parseTaskFields(await readJson(request)))
    if (!task) return NextResponse.json({ error: "Task not found" }, { status: 404 })
    return NextResponse.json(task)
  } catch (error) {
    return apiError("Failed to update task", error)
  }
}

export async function DELETE(_request: NextRequest, { params }: Context) {
  try {
    await deleteTask(parseId((await params).id))
    return NextResponse.json({ success: true })
  } catch (error) {
    return apiError("Failed to delete task", error)
  }
}
