"use client"

import type { Task, TaskStatus } from "@/lib/board"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Calendar, User, AlertCircle, MoreHorizontal, Edit, Trash2, GripVertical } from "lucide-react"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { useDrag, useDrop } from "react-dnd"
import { format, isBefore, parseISO, startOfDay } from "date-fns"
import { useRef } from "react"

interface TaskCardProps {
  task: Task
  index: number
  onEdit: (task: Task) => void
  onDelete: (id: number) => void
  onReorder: (dragIndex: number, hoverIndex: number) => void
  onMoveToColumn: (taskId: number, newStatus: TaskStatus) => void
}

const priorityColors = {
  low: "bg-green-100 text-green-800 border-green-200",
  medium: "bg-yellow-100 text-yellow-800 border-yellow-200",
  high: "bg-orange-100 text-orange-800 border-orange-200",
  urgent: "bg-red-100 text-red-800 border-red-200",
}

const priorityIcons = {
  low: "🟢",
  medium: "🟡",
  high: "🟠",
  urgent: "🔴",
}

export function TaskCard({ task, index, onEdit, onDelete, onReorder, onMoveToColumn }: TaskCardProps) {
  const ref = useRef<HTMLDivElement>(null)

  // Drag for moving between columns
  const [{ isDraggingColumn }, dragColumn] = useDrag(() => ({
    type: "task-column",
    item: { id: task.id, status: task.status },
    collect: (monitor) => ({
      isDraggingColumn: monitor.isDragging(),
    }),
    end: (item, monitor) => {
      const dropResult = monitor.getDropResult<{ status: TaskStatus }>()
      if (dropResult && dropResult.status !== task.status) {
        onMoveToColumn(task.id, dropResult.status)
      }
    },
  }), [task.id, task.status, onMoveToColumn])

  // Drag and drop for reordering within the same column
  const [{ isDraggingReorder }, dragReorder] = useDrag(() => ({
    type: "task-reorder",
    item: { index, id: task.id, status: task.status },
    collect: (monitor) => ({
      isDraggingReorder: monitor.isDragging(),
    }),
  }), [index, task.id, task.status])

  const [{ isOver, canDrop }, drop] = useDrop(() => ({
    accept: "task-reorder",
    hover: (item: { index: number; id: number; status: string }, monitor) => {
      if (!ref.current) return

      const dragIndex = item.index
      const hoverIndex = index

      // Don't replace items with themselves
      if (dragIndex === hoverIndex) return

      // Only allow reordering within the same status
      if (item.status !== task.status) return

      // Determine rectangle on screen
      const hoverBoundingRect = ref.current.getBoundingClientRect()

      // Get vertical middle
      const hoverMiddleY = (hoverBoundingRect.bottom - hoverBoundingRect.top) / 2

      // Determine mouse position
      const clientOffset = monitor.getClientOffset()
      if (!clientOffset) return

      // Get pixels to the top
      const hoverClientY = clientOffset.y - hoverBoundingRect.top

      // Only perform the move when the mouse has crossed half of the items height
      if (dragIndex < hoverIndex && hoverClientY < hoverMiddleY) return
      if (dragIndex > hoverIndex && hoverClientY > hoverMiddleY) return

      // Time to actually perform the action
      onReorder(dragIndex, hoverIndex)

      // Note: we're mutating the monitor item here!
      item.index = hoverIndex
    },
    collect: (monitor) => ({
      isOver: monitor.isOver(),
      canDrop: monitor.canDrop(),
    }),
  }), [index, task.status, onReorder])

  // Combine refs
  drop(ref)

  const isOverdue = task.status !== "done" && task.due_date && isBefore(parseISO(task.due_date), startOfDay(new Date()))
  const isDragging = isDraggingColumn || isDraggingReorder

  return (
    <Card
      ref={ref}
      className={`group relative transition-all duration-200 ${
        isDragging ? "opacity-30 scale-105 rotate-2 z-50" : "hover:shadow-lg hover:scale-[1.02]"
      } ${isOver && canDrop ? "border-blue-400 border-2 bg-blue-50" : ""} ${
        isOverdue ? "border-red-200 bg-red-50" : ""
      } cursor-pointer`}
    >
      {/* Drag handle for reordering */}
      <div
        ref={(node) => {
          dragReorder(node)
        }}
        className="absolute left-2 top-1/2 transform -translate-y-1/2 [@media(hover:hover)]:opacity-0 group-hover:!opacity-100 transition-opacity duration-200 cursor-grab active:cursor-grabbing z-10"
        title="Drag to reorder within column"
      >
        <div className="bg-white rounded p-1 shadow-md border">
          <GripVertical className="h-4 w-4 text-gray-500" />
        </div>
      </div>

      {/* Main card content - drag for column movement */}
      <div ref={(node) => {
          dragColumn(node)
        }} className="w-full">
        <CardHeader className="pb-2 pl-8">
          <div className="flex items-start justify-between">
            <h3 className="font-semibold text-sm leading-tight flex-1 min-w-0 break-words pr-2">{task.title}</h3>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 w-6 p-0 [@media(hover:hover)]:opacity-0 group-hover:!opacity-100 focus-visible:!opacity-100 data-[state=open]:!opacity-100 transition-opacity"
                  aria-label={`Actions for ${task.title}`}
                  onClick={(e) => e.stopPropagation()}
                >
                  <MoreHorizontal className="h-3 w-3" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => onEdit(task)}>
                  <Edit className="h-3 w-3 mr-2" />
                  Edit
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => onDelete(task.id)} className="text-red-600">
                  <Trash2 className="h-3 w-3 mr-2" />
                  Delete
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </CardHeader>
        <CardContent className="pt-0 pl-8">
          {task.description && <p className="text-xs text-muted-foreground mb-3 line-clamp-2 break-words">{task.description}</p>}

          <div className="flex flex-wrap gap-2 mb-3">
            <Badge variant="outline" className={`text-xs ${priorityColors[task.priority]}`}>
              <span className="mr-1">{priorityIcons[task.priority]}</span>
              {task.priority}
            </Badge>
          </div>

          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <div className="flex items-center gap-2">
              {task.assignee && (
                <div className="flex items-center gap-1">
                  <User className="h-3 w-3" />
                  <span className="truncate max-w-[80px]">{task.assignee}</span>
                </div>
              )}
            </div>

            {task.due_date && (
              <div className={`flex items-center gap-1 ${isOverdue ? "text-red-600" : ""}`}>
                {isOverdue && <AlertCircle className="h-3 w-3" />}
                <Calendar className="h-3 w-3" />
                <span>{format(parseISO(task.due_date), "MMM d")}</span>
              </div>
            )}
          </div>
        </CardContent>
      </div>

      {/* Drop indicator */}
      {isOver && canDrop && (
        <div className="absolute inset-0 border-2 border-dashed border-blue-400 bg-blue-50 bg-opacity-50 rounded-lg pointer-events-none">
          <div className="flex items-center justify-center h-full">
            <span className="text-blue-600 text-sm font-medium">Drop here to reorder</span>
          </div>
        </div>
      )}
    </Card>
  )
}
