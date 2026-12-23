"use client"

import type { Task } from "@/lib/db"
import { TaskCard } from "./task-card"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { useDrop } from "react-dnd"
import { Plus, ArrowUpDown } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useCallback } from "react"

interface KanbanColumnProps {
  title: string
  status: "todo" | "in-progress" | "done"
  tasks: Task[]
  onTaskMove: (taskId: number, newStatus: string) => void
  onTaskReorder: (status: string, dragIndex: number, hoverIndex: number) => void
  onTaskReorderEnd: (status: string) => void
  onEdit: (task: Task) => void
  onDelete: (id: number) => void
  onAddTask: (status: string) => void
}

const statusColors = {
  todo: "bg-slate-100 border-slate-200",
  "in-progress": "bg-blue-100 border-blue-200",
  done: "bg-green-100 border-green-200",
}

const statusIcons = {
  todo: "📋",
  "in-progress": "⚡",
  done: "✅",
}

export function KanbanColumn({
  title,
  status,
  tasks,
  onTaskMove,
  onTaskReorder,
  onTaskReorderEnd,
  onEdit,
  onDelete,
  onAddTask,
}: KanbanColumnProps) {
  // Drop zone for moving tasks between columns
  const [{ isOverColumn }, dropColumn] = useDrop(() => ({
    accept: "task-column",
    drop: () => ({ status }),
    collect: (monitor) => ({
      isOverColumn: monitor.isOver(),
    }),
  }), [status])

  // Drop zone for reordering - triggers API call when drop ends
  const [, dropReorder] = useDrop(() => ({
    accept: "task-reorder",
    drop: (item: { status: string }) => {
      // Only call API when drop ends and it's within the same column
      if (item.status === status) {
        onTaskReorderEnd(status)
      }
    },
  }), [status, onTaskReorderEnd])

  // Handle reordering within the same column (LOCAL ONLY)
  const handleReorder = useCallback(
    (dragIndex: number, hoverIndex: number) => {
      onTaskReorder(status, dragIndex, hoverIndex)
    },
    [status, onTaskReorder],
  )

  return (
    <div className="flex-1 min-w-[320px]">
      <Card
        className={`h-full transition-all duration-200 ${statusColors[status]} ${
          isOverColumn ? "ring-2 ring-blue-400 ring-opacity-50 bg-blue-50" : ""
        }`}
      >
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <span>{statusIcons[status]}</span>
              {title}
              <Badge variant="secondary" className="ml-auto">
                {tasks.length}
              </Badge>
            </CardTitle>
          </div>
          <div className="flex gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onAddTask(status)}
              className="flex-1 justify-start text-muted-foreground hover:text-foreground"
            >
              <Plus className="h-4 w-4 mr-2" />
              Add task
            </Button>
            {tasks.length > 1 && (
              <Button
                variant="ghost"
                size="sm"
                className="text-muted-foreground hover:text-foreground px-2"
                title="Drag tasks to reorder"
              >
                <ArrowUpDown className="h-4 w-4" />
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent
          ref={(node) => {
            dropColumn(node)
            dropReorder(node)
          }}
          className={`space-y-3 min-h-[300px] transition-all duration-200 ${
            isOverColumn ? "bg-blue-50 border-2 border-dashed border-blue-300 rounded-lg" : ""
          }`}
        >
          {tasks.map((task, index) => (
            <TaskCard
              key={task.id}
              task={task}
              index={index}
              onEdit={onEdit}
              onDelete={onDelete}
              onReorder={handleReorder}
              onReorderEnd={onTaskReorderEnd}
              onMoveToColumn={onTaskMove}
            />
          ))}
          {tasks.length === 0 && (
            <div className="text-center text-muted-foreground text-sm py-12">
              <div className="mb-2">No tasks yet</div>
              <p className="text-xs">
                Drag tasks here or click <strong>&quot;Add task&quot;</strong> above
              </p>
            </div>
          )}
          {isOverColumn && (
            <div className="text-center text-blue-600 text-sm py-4 border-2 border-dashed border-blue-300 rounded-lg bg-blue-50">
              Drop task here to move to {title}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
