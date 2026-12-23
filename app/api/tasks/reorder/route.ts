import { type NextRequest, NextResponse } from "next/server"
import { reorderTasks } from "@/lib/db"
import { apiError } from "@/lib/api-error"
import { parseReorder, readJson } from "@/lib/task-input"

export async function PUT(request: NextRequest) {
  try {
    await reorderTasks(parseReorder(await readJson(request)))
    return NextResponse.json({ success: true })
  } catch (error) {
    return apiError("Failed to reorder tasks", error)
  }
}
