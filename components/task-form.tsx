"use client"

import type React from "react"
import type { Task } from "@/lib/db"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { useState, useEffect } from "react"
import { RefreshCw, CheckCircle, Save, Plus } from "lucide-react"

interface TaskFormProps {
  task?: Task | null
  isOpen: boolean
  onClose: () => void
  onSubmit: (taskData: any) => void
  submitting?: boolean
}

export function TaskForm({ task, isOpen, onClose, onSubmit, submitting = false }: TaskFormProps) {
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    priority: "medium",
    assignee: "",
    due_date: "",
    status: "todo",
  })

  const [formErrors, setFormErrors] = useState<Record<string, string>>({})

  const resetForm = () => {
    setFormData({
      title: "",
      description: "",
      priority: "medium",
      assignee: "",
      due_date: "",
      status: "todo",
    })
    setFormErrors({})
  }

  useEffect(() => {
    if (isOpen) {
      if (task) {
        console.log("TaskForm: Loading task for editing:", task)
        setFormData({
          title: task.title || "",
          description: task.description || "",
          priority: task.priority || "medium",
          assignee: task.assignee || "",
          due_date: task.due_date || "",
          status: task.status || "todo",
        })
      } else {
        console.log("TaskForm: Resetting form for new task")
        resetForm()
      }
      setFormErrors({})
    }
  }, [task, isOpen])

  const validateForm = () => {
    const errors: Record<string, string> = {}

    if (!formData.title.trim()) {
      errors.title = "Title is required"
    }

    if (formData.title.length > 255) {
      errors.title = "Title must be less than 255 characters"
    }

    setFormErrors(errors)
    return Object.keys(errors).length === 0
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (submitting) return

    if (!validateForm()) {
      return
    }

    // Clean the form data before submitting
    const cleanData = {
      title: formData.title.trim(),
      description: formData.description.trim() || null,
      priority: formData.priority,
      assignee: formData.assignee.trim() || null,
      due_date: formData.due_date || null,
      status: formData.status,
    }

    console.log("TaskForm: Submitting clean data:", cleanData)
    onSubmit(cleanData)
  }

  const handleClose = () => {
    if (!submitting) {
      onClose()
    }
  }

  const isEditing = !!task

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[500px] max-h-[90vh] overflow-y-auto">
        <DialogHeader className="space-y-3">
          <DialogTitle className="text-xl font-semibold flex items-center gap-2">
            {isEditing ? (
              <>
                <Save className="h-5 w-5 text-blue-600" />
                Edit Task
              </>
            ) : (
              <>
                <Plus className="h-5 w-5 text-green-600" />
                Create New Task
              </>
            )}
          </DialogTitle>
          {isEditing && (
            <p className="text-sm text-muted-foreground">
              Editing: <span className="font-medium">{task?.title}</span>
            </p>
          )}
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="title" className="text-sm font-medium">
              Title <span className="text-red-500">*</span>
            </Label>
            <Input
              id="title"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              required
              disabled={submitting}
              placeholder="Enter a clear, descriptive title"
              className={`${formErrors.title ? "border-red-500 focus:border-red-500" : ""}`}
            />
            {formErrors.title && <p className="text-sm text-red-500 flex items-center gap-1">{formErrors.title}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="description" className="text-sm font-medium">
              Description
            </Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              rows={4}
              disabled={submitting}
              placeholder="Add more details about this task (optional)"
              className="resize-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="priority" className="text-sm font-medium">
                Priority
              </Label>
              <Select
                value={formData.priority}
                onValueChange={(value) => setFormData({ ...formData, priority: value })}
                disabled={submitting}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">🟢 Low Priority</SelectItem>
                  <SelectItem value="medium">🟡 Medium Priority</SelectItem>
                  <SelectItem value="high">🟠 High Priority</SelectItem>
                  <SelectItem value="urgent">🔴 Urgent</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="status" className="text-sm font-medium">
                Status
              </Label>
              <Select
                value={formData.status}
                onValueChange={(value) => setFormData({ ...formData, status: value })}
                disabled={submitting}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todo">📋 To Do</SelectItem>
                  <SelectItem value="in-progress">⚡ In Progress</SelectItem>
                  <SelectItem value="done">✅ Done</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="assignee" className="text-sm font-medium">
              Assignee
            </Label>
            <Input
              id="assignee"
              value={formData.assignee}
              onChange={(e) => setFormData({ ...formData, assignee: e.target.value })}
              placeholder="Who is responsible for this task?"
              disabled={submitting}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="due_date" className="text-sm font-medium">
              Due Date
            </Label>
            <Input
              id="due_date"
              type="date"
              value={formData.due_date}
              onChange={(e) => setFormData({ ...formData, due_date: e.target.value })}
              disabled={submitting}
              min={isEditing ? undefined : new Date().toISOString().split("T")[0]} // New tasks cannot start overdue
            />
          </div>

          <DialogFooter className="flex gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={handleClose}
              disabled={submitting}
              className="flex-1 bg-transparent"
            >
              Cancel
            </Button>
            <Button type="submit" disabled={submitting || !formData.title.trim()} className="flex-1">
              {submitting ? (
                <>
                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                  {isEditing ? "Updating..." : "Creating..."}
                </>
              ) : (
                <>
                  {isEditing ? (
                    <>
                      <Save className="h-4 w-4 mr-2" />
                      Update Task
                    </>
                  ) : (
                    <>
                      <CheckCircle className="h-4 w-4 mr-2" />
                      Create Task
                    </>
                  )}
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
