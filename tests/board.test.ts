import assert from "node:assert/strict"
import { test } from "node:test"
import { addTask, deleteTask, parseTasks, reorderColumn, sampleTasks, saveTask, toDateKey, updateTask } from "../lib/board"

const titles = (tasks: { title: string; status: string }[], status: string) =>
  tasks.filter((t) => t.status === status).map((t) => t.title[0])
const fields = { title: "New", description: null, status: "todo", priority: "low", assignee: null, due_date: null } as const

test("a first visit gets samples, and an emptied board stays empty", () => {
  assert.equal(parseTasks(null).length, 7)
  assert.deepEqual(parseTasks("[]"), [])
})

test("damaged storage does not break the board", () => {
  assert.equal(parseTasks("{bad").length, 7)
  assert.equal(parseTasks('{"a":1}').length, 7)
  const [good] = sampleTasks()
  assert.deepEqual(parseTasks(JSON.stringify([good, null, { id: 2 }, { ...good, status: "later" }])), [good])
})

test("a bad date is cleared without losing the task", () => {
  const [good] = sampleTasks()
  for (const due_date of ["2026-13-45", "2026-02-30", "20270-01-05", 5]) {
    assert.deepEqual(parseTasks(JSON.stringify([{ ...good, due_date }])), [{ ...good, due_date: null }])
  }
  const leapDay = { ...good, due_date: "2028-02-29" }
  assert.deepEqual(parseTasks(JSON.stringify([leapDay])), [leapDay])
})

test("repeated ids are made unique", () => {
  const [a, b] = sampleTasks()
  const ids = parseTasks(JSON.stringify([a, { ...a, title: "Twin" }, b])).map((t) => t.id)
  assert.deepEqual(ids, [1, 3, 2])
})

test("saving a task that another tab deleted adds it back", () => {
  const tasks = saveTask(deleteTask(sampleTasks(), 1), 1, { ...fields, title: "Kept" })
  assert.equal(tasks.length, 7)
  assert.equal(tasks.at(-1)?.title, "Kept")
})

test("saved tasks read back unchanged", () => {
  const tasks = addTask(sampleTasks(), fields)
  assert.deepEqual(parseTasks(JSON.stringify(tasks)), tasks)
})

test("add, edit, move and delete", () => {
  let tasks = addTask(sampleTasks(), fields)
  assert.equal(tasks.at(-1)?.id, 8)
  tasks = updateTask(tasks, 1, { title: "Zed" })
  assert.deepEqual(titles(tasks, "todo"), ["Z", "I", "W", "N"])
  tasks = updateTask(tasks, 1, { status: "done" })
  assert.deepEqual(titles(tasks, "done"), ["S", "C", "Z"])
  tasks = deleteTask(tasks, 1)
  assert.equal(tasks.some((t) => t.id === 1), false)
})

test("reordering stays inside one column", () => {
  const tasks = reorderColumn(sampleTasks(), "todo", 2, 0)
  assert.deepEqual(titles(tasks, "todo"), ["W", "D", "I"])
  assert.deepEqual(titles(tasks, "done"), ["S", "C"])
  assert.equal(reorderColumn(tasks, "todo", 0, 9), tasks)
})

test("dates are local calendar days", () => {
  assert.equal(toDateKey(new Date(2026, 11, 23, 1, 0)), "2026-12-23")
})
