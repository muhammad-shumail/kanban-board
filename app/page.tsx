"use client"

import { useCallback, useState } from "react"
import { DndProvider } from "react-dnd"
import { HTML5Backend } from "react-dnd-html5-backend"
import Link from "next/link"
import { ArrowLeft, Database, Info, Plus } from "lucide-react"
import { KanbanColumn } from "@/components/kanban-column"
import { TaskForm } from "@/components/task-form"
import { LoadingSpinner } from "@/components/loading-spinner"
import { Button } from "@/components/ui/button"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { useBoard } from "@/hooks/use-board"
import * as board from "@/lib/board"
import type { Task, TaskFields, TaskStatus } from "@/lib/board"

export default function KanbanBoard() {
  const { tasks, change, canSave } = useBoard()
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingTask, setEditingTask] = useState<Task | null>(null)
  const [newTaskStatus, setNewTaskStatus] = useState<TaskStatus>("todo")

  const handleTaskMove = useCallback(
    (id: number, status: TaskStatus) => change((all) => board.updateTask(all, id, { status })),
    [change],
  )
  const handleTaskReorder = useCallback(
    (status: TaskStatus, from: number, to: number) => change((all) => board.reorderColumn(all, status, from, to)),
    [change],
  )
  const handleTaskDelete = useCallback((id: number) => change((all) => board.deleteTask(all, id)), [change])

  const handleEdit = (task: Task) => {
    setEditingTask(task)
    setIsFormOpen(true)
  }

  const handleAddTask = (status: TaskStatus) => {
    setNewTaskStatus(status)
    setEditingTask(null)
    setIsFormOpen(true)
  }

  const handleCloseForm = () => {
    setIsFormOpen(false)
    setEditingTask(null)
  }

  const handleTaskSubmit = (fields: TaskFields) => {
    change((all) => (editingTask ? board.updateTask(all, editingTask.id, fields) : board.addTask(all, fields)))
    handleCloseForm()
  }

  if (tasks === null) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <LoadingSpinner size="lg" text="Loading your board..." />
      </div>
    )
  }

  const columns: { title: string; status: TaskStatus }[] = [
    { title: "To Do", status: "todo" },
    { title: "In Progress", status: "in-progress" },
    { title: "Done", status: "done" },
  ]
  const count = (status: TaskStatus) => tasks.filter((task) => task.status === status).length

  return (
    <DndProvider backend={HTML5Backend}>
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-6">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col gap-4 mb-6 lg:flex-row lg:items-center lg:justify-between">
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
              <p className="text-sm text-gray-500 mt-1">
                Total tasks: {tasks.length} | To-Do: {count("todo")} | In Progress: {count("in-progress")} | Done:{" "}
                {count("done")}
              </p>
            </div>
            <Button onClick={() => handleAddTask("todo")} className="self-start lg:self-auto">
              <Plus className="h-4 w-4 mr-2" />
              Add Task
            </Button>
          </div>

          {/* Instructions */}
          <Alert className="mb-6 border-blue-200 bg-blue-50">
            <Info className="h-4 w-4 text-blue-600" />
            <AlertDescription className="text-blue-800">
              <strong>How to use:</strong> Hover over tasks to see the grip handle (⋮⋮) for reordering within columns,
              or drag the entire card to move between columns. Changes are saved automatically when you finish dragging.
              On a phone or tablet, use a task&apos;s ⋯ menu to edit it and change its column. Your board is saved in this
              browser only.
            </AlertDescription>
          </Alert>

          {!canSave && (
            <Alert variant="destructive" className="mb-6">
              <Database className="h-4 w-4" />
              <AlertDescription>
                This browser is blocking storage, so changes will be lost when you close the page.
              </AlertDescription>
            </Alert>
          )}

          <div className="flex gap-6 overflow-x-auto pb-6">
            {columns.map(({ title, status }) => (
              <KanbanColumn
                key={status}
                title={title}
                status={status}
                tasks={tasks.filter((task) => task.status === status)}
                onTaskMove={handleTaskMove}
                onTaskReorder={handleTaskReorder}
                onEdit={handleEdit}
                onDelete={handleTaskDelete}
                onAddTask={handleAddTask}
              />
            ))}
          </div>
        </div>

        <TaskForm
          task={editingTask}
          defaultStatus={newTaskStatus}
          isOpen={isFormOpen}
          onClose={handleCloseForm}
          onSubmit={handleTaskSubmit}
        />
      </div>
    </DndProvider>
  )
}
