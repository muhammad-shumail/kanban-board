"use client"

import { useCallback, useEffect, useState } from "react"
import { parseTasks, STORAGE_KEY, type Task } from "@/lib/board"

/** The task list, saved in this browser. `tasks` is null until it has been read. */
export function useBoard() {
  const [tasks, setTasks] = useState<Task[] | null>(null)
  const [canSave, setCanSave] = useState(true)

  useEffect(() => {
    let stored: string | null = null
    try {
      stored = window.localStorage.getItem(STORAGE_KEY)
    } catch {
      setCanSave(false) // storage is blocked, so work in memory only
    }
    setTasks(parseTasks(stored))

    // Keep two open tabs from overwriting each other
    const sync = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY) setTasks(parseTasks(event.newValue))
    }
    window.addEventListener("storage", sync)
    return () => window.removeEventListener("storage", sync)
  }, [])

  useEffect(() => {
    if (tasks === null) return
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks))
    } catch {
      setCanSave(false)
    }
  }, [tasks])

  const change = useCallback((update: (tasks: Task[]) => Task[]) => {
    setTasks((current) => (current === null ? current : update(current)))
  }, [])

  return { tasks, change, canSave }
}
