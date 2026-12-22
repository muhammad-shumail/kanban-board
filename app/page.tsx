"use client"

import { useState, useEffect, useCallback, useRef } from "react"
import { DndProvider } from "react-dnd"
import { HTML5Backend } from "react-dnd-html5-backend"
import type { Task } from "@/lib/db"
import { KanbanColumn } from "@/components/kanban-column"
import { TaskForm } from "@/components/task-form"
import { LoadingSpinner } from "@/components/loading-spinner"
import { Button } from "@/components/ui/button"
import { Plus, RefreshCw, Database, Activity, Info, ArrowLeft } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { getApiUrl } from "@/lib/utils"
import Link from "next/link"

export default function KanbanBoard() {
  const [tasks, setTasks] = useState<Task[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingTask, setEditingTask] = useState<Task | null>(null)
  const [newTaskStatus, setNewTaskStatus] = useState<string>("todo")
  const [submitting, setSubmitting] = useState(false)
  const [healthStatus, setHealthStatus] = useState<any>(null)
  const [isReordering, setIsReordering] = useState(false)

  // Track pending reorder operations per status
  const pendingReorders = useRef<{ [status: string]: boolean }>({})
  const reorderTimeouts = useRef<{ [status: string]: NodeJS.Timeout }>({})

  const { toast } = useToast()

  const checkHealth = async () => {
    try {
      const response = await fetch(getApiUrl("/health"))
      const health = await response.json()
      setHealthStatus(health)
      console.log("Health check:", health)
    } catch (error) {
      console.error("Health check failed:", error)
    }
  }

  const fetchTasks = async () => {
    try {
      setError(null)
      console.log("Frontend: Starting to fetch tasks...")

      const response = await fetch(getApiUrl("/tasks"), {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
        },
        cache: "no-store",
      })

      console.log("Frontend: Response status:", response.status)

      if (!response.ok) {
        let errorMessage = `HTTP ${response.status}: ${response.statusText}`
        try {
          const errorData = await response.json()
          errorMessage = errorData.error || errorMessage
          console.error("Frontend: Server error details:", errorData)
        } catch (jsonError) {
          try {
            const errorText = await response.text()
            console.error("Frontend: Raw error response:", errorText.substring(0, 500))
            errorMessage = `Server error: ${errorText.substring(0, 100)}...`
          } catch (textError) {
            console.error("Frontend: Could not read error response")
          }
        }
        throw new Error(errorMessage)
      }

      const data = await response.json()
      console.log("Frontend: Successfully fetched", data.length, "tasks")
      setTasks(data)
    } catch (error) {
      console.error("Frontend: Error fetching tasks:", error)
      const errorMessage = error instanceof Error ? error.message : "Failed to fetch tasks"
      setError(errorMessage)
      toast({
        title: "Database Connection Error",
        description: errorMessage,
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    checkHealth()
    fetchTasks()
  }, [])

  const handleTaskMove = async (taskId: number, newStatus: string) => {
    console.log("Frontend: Moving task", taskId, "to", newStatus)

    const taskBeingMoved = tasks.find((task) => task.id === taskId)
    const statusNames = {
      todo: "To Do",
      "in-progress": "In Progress",
      done: "Done",
    }

    // Optimistic update
    const originalTasks = [...tasks]
    setTasks((prev) => prev.map((task) => (task.id === taskId ? { ...task, status: newStatus as any } : task)))

    try {
      const response = await fetch(getApiUrl(`/tasks/${taskId}`), {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      })

      if (!response.ok) {
        let errorMessage = "Failed to update task"
        try {
          const errorData = await response.json()
          errorMessage = errorData.error || errorMessage
        } catch {
          errorMessage = `HTTP ${response.status}: ${response.statusText}`
        }
        throw new Error(errorMessage)
      }

      const updatedTask = await response.json()
      console.log("Frontend: Task moved successfully:", updatedTask)

      setTasks((prev) => prev.map((task) => (task.id === taskId ? updatedTask : task)))

      toast({
        title: "🚀 Task Moved",
        description: `"${taskBeingMoved?.title || "Task"}" moved to ${statusNames[newStatus as keyof typeof statusNames]}`,
      })
    } catch (error) {
      console.error("Frontend: Error moving task:", error)
      setTasks(originalTasks)
      toast({
        title: "❌ Move Failed",
        description: error instanceof Error ? error.message : "Failed to move task",
        variant: "destructive",
      })
    }
  }

  // LOCAL reordering only - no API calls during drag
  const handleTaskReorder = useCallback((status: string, dragIndex: number, hoverIndex: number) => {
    console.log("Frontend: LOCAL reorder in", status, "from", dragIndex, "to", hoverIndex)

    setTasks((prevTasks) => {
      const statusTasks = prevTasks.filter((task) => task.status === status)
      const otherTasks = prevTasks.filter((task) => task.status !== status)

      if (dragIndex < 0 || hoverIndex < 0 || dragIndex >= statusTasks.length || hoverIndex >= statusTasks.length) {
        return prevTasks
      }

      // Create a copy and reorder
      const reorderedTasks = [...statusTasks]
      const [draggedTask] = reorderedTasks.splice(dragIndex, 1)
      reorderedTasks.splice(hoverIndex, 0, draggedTask)

      return [...otherTasks, ...reorderedTasks]
    })

    // Mark that this status has pending changes
    pendingReorders.current[status] = true
  }, [])

  // API call only when drag ends
  const handleTaskReorderEnd = useCallback(
    async (status: string) => {
      // Only proceed if there are pending changes for this status
      if (!pendingReorders.current[status]) {
        return
      }

      // Clear the pending flag
      pendingReorders.current[status] = false

      // Clear any existing timeout for this status
      if (reorderTimeouts.current[status]) {
        clearTimeout(reorderTimeouts.current[status])
      }

      // Debounce the API call by 300ms
      reorderTimeouts.current[status] = setTimeout(async () => {
        if (isReordering) return

        console.log("Frontend: API reorder for status:", status)
        setIsReordering(true)

        try {
          // Get current tasks for this status
          const statusTasks = tasks.filter((task) => task.status === status)

          // Prepare the position updates for the backend
          const taskUpdates = statusTasks.map((task, index) => ({
            id: task.id,
            position: index + 1,
          }))

          console.log("Frontend: Sending reorder API call:", taskUpdates)

          const response = await fetch(getApiUrl("/tasks/reorder"), {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ taskUpdates }),
          })

          if (!response.ok) {
            let errorMessage = "Failed to reorder tasks"
            try {
              const errorData = await response.json()
              errorMessage = errorData.error || errorMessage
            } catch {
              errorMessage = `HTTP ${response.status}: ${response.statusText}`
            }
            throw new Error(errorMessage)
          }

          console.log("Frontend: Tasks reordered successfully")

          toast({
            title: "📋 Tasks Reordered",
            description: `Updated order for ${statusTasks.length} tasks in ${status}`,
          })
        } catch (error) {
          console.error("Frontend: Error reordering tasks:", error)

          // Revert to original order on error
          await fetchTasks()

          toast({
            title: "❌ Reorder Failed",
            description: error instanceof Error ? error.message : "Failed to reorder tasks",
            variant: "destructive",
          })
        } finally {
          setIsReordering(false)
        }
      }, 300) // 300ms debounce
    },
    [tasks, toast, isReordering],
  )

  // Cleanup timeouts on unmount
  useEffect(() => {
    return () => {
      Object.values(reorderTimeouts.current).forEach(clearTimeout)
    }
  }, [])

  const handleTaskSubmit = async (taskData: any) => {
    setSubmitting(true)
    console.log("Frontend: Submitting task:", taskData)

    try {
      if (editingTask) {
        const response = await fetch(getApiUrl(`/tasks/${editingTask.id}`), {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(taskData),
        })

        if (!response.ok) {
          const errorData = await response.json()
          throw new Error(errorData.error || "Failed to update task")
        }

        const updatedTask = await response.json()
        console.log("Frontend: Task updated:", updatedTask)
        setTasks((prev) => prev.map((task) => (task.id === editingTask.id ? updatedTask : task)))

        setIsFormOpen(false)
        setEditingTask(null)

        toast({
          title: "✅ Task Updated",
          description: `"${updatedTask.title}" has been updated successfully`,
        })
      } else {
        const response = await fetch(getApiUrl("/tasks"), {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...taskData, status: newTaskStatus }),
        })

        if (!response.ok) {
          const errorData = await response.json()
          console.error("Frontend: Server error:", errorData)
          throw new Error(errorData.error || "Failed to create task")
        }

        const newTask = await response.json()
        console.log("Frontend: Task created:", newTask)
        setTasks((prev) => [...prev, newTask])

        setIsFormOpen(false)
        setEditingTask(null)
        setNewTaskStatus("todo")

        toast({
          title: "🎉 Task Created",
          description: `"${newTask.title}" has been added to ${newTask.status === "todo" ? "To Do" : newTask.status === "in-progress" ? "In Progress" : "Done"}`,
        })
      }
    } catch (error) {
      console.error("Frontend: Error submitting task:", error)
      toast({
        title: "❌ Error",
        description: error instanceof Error ? error.message : "Failed to save task",
        variant: "destructive",
      })
    } finally {
      setSubmitting(false)
    }
  }

  const handleTaskDelete = async (taskId: number) => {
    console.log("Frontend: Deleting task", taskId)

    const taskBeingDeleted = tasks.find((task) => task.id === taskId)
    const originalTasks = [...tasks]
    setTasks((prev) => prev.filter((task) => task.id !== taskId))

    try {
      const response = await fetch(getApiUrl(`/tasks/${taskId}`), {
        method: "DELETE",
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || "Failed to delete task")
      }

      console.log("Frontend: Task deleted successfully")
      toast({
        title: "🗑️ Task Deleted",
        description: `"${taskBeingDeleted?.title || "Task"}" has been deleted successfully`,
      })
    } catch (error) {
      console.error("Frontend: Error deleting task:", error)
      setTasks(originalTasks)
      toast({
        title: "❌ Delete Failed",
        description: error instanceof Error ? error.message : "Failed to delete task",
        variant: "destructive",
      })
    }
  }

  const handleEdit = (task: Task) => {
    console.log("Frontend: Editing task:", task)
    setEditingTask(task)
    setIsFormOpen(true)
  }

  const handleAddTask = (status: string) => {
    console.log("Frontend: Adding new task with status:", status)
    setNewTaskStatus(status)
    setEditingTask(null)
    setIsFormOpen(true)
  }

  const handleCloseForm = () => {
    setIsFormOpen(false)
    setEditingTask(null)
    setNewTaskStatus("todo")
  }

  const todoTasks = tasks.filter((task) => task.status === "todo")
  const inProgressTasks = tasks.filter((task) => task.status === "in-progress")
  const doneTasks = tasks.filter((task) => task.status === "done")

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <LoadingSpinner size="lg" text="Connecting to database..." />
      </div>
    )
  }

  return (
    <DndProvider backend={HTML5Backend}>
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-6">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center justify-between mb-6">
            <div>
              <div className="flex items-center gap-4 mb-2">
                <Link
                  href="https://shumail.vercel.app"
                  className="flex items-center gap-2 text-blue-600 hover:text-blue-800 transition-colors"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Back to Portfolio
                </Link>
              </div>
              <h1 className="text-3xl font-bold text-gray-900">Kanban Board</h1>
              <p className="text-gray-600 mt-1">Manage your tasks efficiently with drag & drop</p>
              <div className="text-sm text-gray-500 mt-1 flex items-center gap-4">
                <span>
                  Total tasks: {tasks.length} | To-Do: {todoTasks.length} | In Progress: {inProgressTasks.length} |
                  Done: {doneTasks.length}
                </span>
                {healthStatus && (
                  <span
                    className={`flex items-center gap-1 ${healthStatus.status === "healthy" ? "text-green-600" : "text-red-600"}`}
                  >
                    <Activity className="h-3 w-3" />
                    {healthStatus.status === "healthy" ? "DB Connected" : "DB Error"}
                  </span>
                )}
                {isReordering && (
                  <span className="flex items-center gap-1 text-blue-600">
                    <RefreshCw className="h-3 w-3 animate-spin" />
                    Saving order...
                  </span>
                )}
              </div>
            </div>
            <div className="flex gap-3">
              <Button variant="outline" onClick={checkHealth} size="sm">
                <Activity className="h-4 w-4 mr-2" />
                Health Check
              </Button>
              <Button variant="outline" onClick={fetchTasks} disabled={loading}>
                <RefreshCw className={`h-4 w-4 mr-2 ${loading ? "animate-spin" : ""}`} />
                Refresh
              </Button>
              <Button onClick={() => handleAddTask("todo")}>
                <Plus className="h-4 w-4 mr-2" />
                Add Task
              </Button>
            </div>
          </div>

          {/* Instructions */}
          <Alert className="mb-6 border-blue-200 bg-blue-50">
            <Info className="h-4 w-4 text-blue-600" />
            <AlertDescription className="text-blue-800">
              <strong>How to use:</strong> Hover over tasks to see the grip handle (⋮⋮) for reordering within columns,
              or drag the entire card to move between columns. Changes are saved automatically when you finish dragging.
            </AlertDescription>
          </Alert>

          {error && (
            <Alert variant="destructive" className="mb-6">
              <Database className="h-4 w-4" />
              <AlertDescription>
                <strong>Database Connection Issue:</strong> {error}
                <div className="mt-2 flex gap-2">
                  <Button variant="outline" size="sm" onClick={fetchTasks} className="bg-transparent">
                    Retry Connection
                  </Button>
                  <Button variant="outline" size="sm" onClick={checkHealth} className="bg-transparent">
                    Check Health
                  </Button>
                </div>
              </AlertDescription>
            </Alert>
          )}

          <div className="flex gap-6 overflow-x-auto pb-6">
            <KanbanColumn
              title="To Do"
              status="todo"
              tasks={todoTasks}
              onTaskMove={handleTaskMove}
              onTaskReorder={handleTaskReorder}
              onTaskReorderEnd={handleTaskReorderEnd}
              onEdit={handleEdit}
              onDelete={handleTaskDelete}
              onAddTask={handleAddTask}
            />
            <KanbanColumn
              title="In Progress"
              status="in-progress"
              tasks={inProgressTasks}
              onTaskMove={handleTaskMove}
              onTaskReorder={handleTaskReorder}
              onTaskReorderEnd={handleTaskReorderEnd}
              onEdit={handleEdit}
              onDelete={handleTaskDelete}
              onAddTask={handleAddTask}
            />
            <KanbanColumn
              title="Done"
              status="done"
              tasks={doneTasks}
              onTaskMove={handleTaskMove}
              onTaskReorder={handleTaskReorder}
              onTaskReorderEnd={handleTaskReorderEnd}
              onEdit={handleEdit}
              onDelete={handleTaskDelete}
              onAddTask={handleAddTask}
            />
          </div>
        </div>

        <TaskForm
          task={editingTask}
          isOpen={isFormOpen}
          onClose={handleCloseForm}
          onSubmit={handleTaskSubmit}
          submitting={submitting}
        />
      </div>
    </DndProvider>
  )
}
