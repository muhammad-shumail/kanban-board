import { NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"

export async function GET() {
  try {
    // Check environment variables
    const envVars = {
      DATABASE_URL: !!process.env.DATABASE_URL,
      POSTGRES_URL: !!process.env.POSTGRES_URL,
      POSTGRES_PRISMA_URL: !!process.env.POSTGRES_PRISMA_URL,
      DATABASE_URL_UNPOOLED: !!process.env.DATABASE_URL_UNPOOLED,
      POSTGRES_URL_NON_POOLING: !!process.env.POSTGRES_URL_NON_POOLING,
    }

    console.log("Health check - Environment variables:", envVars)

    // Try to connect to database
    const databaseUrl = process.env.DATABASE_URL || process.env.POSTGRES_URL || process.env.POSTGRES_PRISMA_URL

    if (!databaseUrl) {
      return NextResponse.json(
        {
          status: "error",
          message: "No database URL found",
          envVars,
        },
        { status: 500 },
      )
    }

    const sql = neon(databaseUrl)

    // Test database connection
    const result = await sql`SELECT 1 as test`

    return NextResponse.json({
      status: "healthy",
      message: "Database connection successful",
      envVars,
      dbTest: result[0],
      timestamp: new Date().toISOString(),
    })
  } catch (error) {
    console.error("Health check failed:", error)
    return NextResponse.json(
      {
        status: "error",
        message: error instanceof Error ? error.message : "Unknown error",
        timestamp: new Date().toISOString(),
      },
      { status: 500 },
    )
  }
}
