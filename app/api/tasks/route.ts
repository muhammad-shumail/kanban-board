import { type NextRequest, NextResponse } from "next/server"
import { getTasks, createTask } from "@/lib/db"
import { isTaskPriority, isTaskStatus } from "@/lib/task-fields"

export async function GET(request: NextRequest) {
  try {
    console.log("API: Starting to fetch tasks...")

    const { searchParams } = new URL(request.url)
    const status = searchParams.get("status")
    const limit = Number.parseInt(searchParams.get("limit") || "50")
    const offset = Number.parseInt(searchParams.get("offset") || "0")

    console.log("API: Fetching tasks with params:", { status, limit, offset })

    const tasks = await getTasks(status || undefined, limit, offset)
    console.log("API: Successfully fetched", tasks.length, "tasks")

    return NextResponse.json(tasks)
  } catch (error) {
    console.error("API: Detailed error fetching tasks:", error)

    return NextResponse.json(
      {
        error: "Failed to fetch tasks",
        details: error instanceof Error ? error.message : "Unknown database error",
        timestamp: new Date().toISOString(),
      },
      { status: 500 },
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    console.log("API: Starting to create task...")

    const body = await request.json()
    console.log("API: Creating task with data:", body)

    const { title, description, status = "todo", priority = "medium", assignee, due_date } = body

    if (!title || title.trim() === "") {
      return NextResponse.json({ error: "Title is required" }, { status: 400 })
    }

    if (title.length > 255) {
      return NextResponse.json({ error: "Title must be 1 to 255 characters" }, { status: 400 })
    }
    if (!isTaskStatus(status) || !isTaskPriority(priority)) {
      return NextResponse.json({ error: "Invalid status or priority" }, { status: 400 })
    }

    const taskData = {
      title: title.trim(),
      description: description?.trim() || null,
      status,
      priority,
      assignee: assignee?.trim() || null,
      due_date: due_date || null,
      board_id: 1,
      user_id: 1,
      position: 0, // This will be calculated in createTask function
    }

    console.log("API: Inserting task data:", taskData)
    const newTask = await createTask(taskData)
    console.log("API: Task created successfully:", newTask[0])

    return NextResponse.json(newTask[0], { status: 201 })
  } catch (error) {
    console.error("API: Detailed error creating task:", error)
    return NextResponse.json(
      {
        error: "Failed to create task",
        details: error instanceof Error ? error.message : "Unknown database error",
        timestamp: new Date().toISOString(),
      },
      { status: 500 },
    )
  }
}
