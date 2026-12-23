import { type NextRequest, NextResponse } from "next/server"
import { updateTask, deleteTask, type Task } from "@/lib/db"
import { isTaskPriority, isTaskStatus } from "@/lib/task-fields"

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const id = Number.parseInt((await params).id)
    if (isNaN(id)) {
      return NextResponse.json({ error: "Invalid task ID" }, { status: 400 })
    }

    const body = await request.json()
    console.log("API: Updating task", id, "with data:", body)

    if (body.title !== undefined && (!String(body.title).trim() || String(body.title).length > 255)) {
      return NextResponse.json({ error: "Title must be 1 to 255 characters" }, { status: 400 })
    }
    if (body.status !== undefined && !isTaskStatus(body.status)) {
      return NextResponse.json({ error: "Invalid status" }, { status: 400 })
    }
    if (body.priority !== undefined && !isTaskPriority(body.priority)) {
      return NextResponse.json({ error: "Invalid priority" }, { status: 400 })
    }

    // Clean the data to ensure JSON serialization
    const cleanUpdates: Partial<Task> = {
      ...(body.title !== undefined && { title: String(body.title) }),
      ...(body.description !== undefined && { description: body.description ? String(body.description) : null }),
      ...(body.status !== undefined && { status: body.status }),
      ...(body.priority !== undefined && { priority: body.priority }),
      ...(body.assignee !== undefined && { assignee: body.assignee ? String(body.assignee) : null }),
      ...(body.due_date !== undefined && { due_date: body.due_date ? String(body.due_date) : null }),
    }

    console.log("API: Clean updates:", cleanUpdates)

    const updatedTask = await updateTask(id, cleanUpdates)

    if (!updatedTask || updatedTask.length === 0) {
      return NextResponse.json({ error: "Task not found" }, { status: 404 })
    }

    console.log("API: Task updated successfully:", updatedTask[0])
    return NextResponse.json(updatedTask[0])
  } catch (error) {
    console.error("API: Detailed error updating task:", error)
    return NextResponse.json(
      {
        error: "Failed to update task",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const id = Number.parseInt((await params).id)
    if (isNaN(id)) {
      return NextResponse.json({ error: "Invalid task ID" }, { status: 400 })
    }

    console.log("API: Deleting task", id)
    await deleteTask(id)
    console.log("API: Task deleted successfully")
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("API: Error deleting task:", error)
    return NextResponse.json(
      {
        error: "Failed to delete task",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  }
}
