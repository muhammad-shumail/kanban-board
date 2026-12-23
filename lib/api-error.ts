import { NextResponse } from "next/server"
import { InputError } from "@/lib/task-input"

/** Bad input is explained to the caller. Anything else is logged here and kept from them. */
export function apiError(message: string, error: unknown) {
  if (error instanceof InputError) {
    return NextResponse.json({ error: error.message }, { status: 400 })
  }
  console.error(message, error)
  return NextResponse.json({ error: message }, { status: 500 })
}
