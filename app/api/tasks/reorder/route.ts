import { type NextRequest, NextResponse } from "next/server"
import { reorderTasks } from "@/lib/db"

export async function PUT(request: NextRequest) {
  try {
    console.log("API: Starting task reorder...")

    const body = await request.json()
    const { taskUpdates } = body

    console.log("API: Reordering tasks with updates:", taskUpdates)

    if (!taskUpdates || !Array.isArray(taskUpdates)) {
      return NextResponse.json({ error: "Invalid task updates format" }, { status: 400 })
    }

    // Validate the task updates
    for (const update of taskUpdates) {
      if (!update.id || typeof update.position !== "number") {
        return NextResponse.json({ error: "Each task update must have id and position" }, { status: 400 })
      }
    }

    await reorderTasks(taskUpdates)

    console.log("API: Tasks reordered successfully")
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("API: Detailed error reordering tasks:", error)
    return NextResponse.json(
      {
        error: "Failed to reorder tasks",
        details: error instanceof Error ? error.message : "Unknown database error",
        timestamp: new Date().toISOString(),
      },
      { status: 500 },
    )
  }
}
