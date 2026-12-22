import { type NextRequest, NextResponse } from "next/server"
import { updateTask, deleteTask } from "@/lib/db"

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const id = Number.parseInt(params.id)
    if (isNaN(id)) {
      return NextResponse.json({ error: "Invalid task ID" }, { status: 400 })
    }

    const body = await request.json()
    console.log("API: Updating task", id, "with data:", body)

    // Clean the data to ensure JSON serialization
    const cleanUpdates = {
      ...(body.title !== undefined && { title: String(body.title) }),
      ...(body.description !== undefined && { description: body.description ? String(body.description) : null }),
      ...(body.status !== undefined && { status: String(body.status) }),
      ...(body.priority !== undefined && { priority: String(body.priority) }),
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

export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const id = Number.parseInt(params.id)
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
