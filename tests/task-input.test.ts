import assert from "node:assert/strict"
import { test } from "node:test"
import { InputError, parseId, parsePage, parseReorder, parseTaskFields, readJson } from "../lib/task-input"

const post = (body: string) => new Request("http://test.local", { method: "POST", body })

test("readJson accepts only a JSON object", async () => {
  assert.deepEqual(await readJson(post('{"title":"a"}')), { title: "a" })
  for (const body of ["{bad", "null", "[]", '"text"', ""]) {
    await assert.rejects(readJson(post(body)), InputError, body)
  }
})

test("ids must be whole positive database integers", () => {
  assert.equal(parseId("42"), 42)
  for (const id of ["abc", "12abc", "0", "-1", "1.5", "99999999999"]) {
    assert.throws(() => parseId(id), InputError, id)
  }
})

test("page sizes are clamped, not trusted", () => {
  assert.equal(parsePage(null, 50, 1, 200), 50)
  assert.equal(parsePage("-1", 50, 1, 200), 1)
  assert.equal(parsePage("100000", 50, 1, 200), 200)
  assert.equal(parsePage("abc", 50, 1, 200), 50)
})

test("task fields are trimmed and absent fields stay absent", () => {
  assert.deepEqual(parseTaskFields({ title: "  Ship  ", assignee: " " }), { title: "Ship", assignee: null })
  assert.deepEqual(parseTaskFields({ due_date: "2028-02-29" }), { due_date: "2028-02-29" })
})

test("bad task fields are rejected", () => {
  const bad = [
    { title: 5 },
    { title: "  " },
    { title: "x".repeat(256) },
    { description: "x".repeat(5001) },
    { assignee: 7 },
    { status: "later" },
    { priority: "max" },
    { due_date: "tomorrow" },
    { due_date: "2027-02-29" },
  ]
  for (const body of bad) assert.throws(() => parseTaskFields(body), InputError, JSON.stringify(body).slice(0, 60))
})

test("reorder updates need numeric ids and positions", () => {
  assert.deepEqual(parseReorder({ taskUpdates: [{ id: 1, position: 2, extra: true }] }), [{ id: 1, position: 2 }])
  for (const taskUpdates of ["x", [null], [{ id: "1", position: 1 }], [{ id: 1, position: -1 }]]) {
    assert.throws(() => parseReorder({ taskUpdates }), InputError, JSON.stringify(taskUpdates))
  }
})
