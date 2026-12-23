import { NextResponse } from "next/server"
import { checkDatabase } from "@/lib/db"

export const dynamic = "force-dynamic"

export async function GET() {
  try {
    await checkDatabase()
    return NextResponse.json({ status: "healthy" })
  } catch (error) {
    console.error("Health check failed:", error)
    return NextResponse.json({ status: "error" }, { status: 500 })
  }
}
