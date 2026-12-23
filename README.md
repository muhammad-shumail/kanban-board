# Kanban Board

A drag-and-drop task board built with Next.js, TypeScript and Postgres.

## Features

- Three columns: To Do, In Progress, Done
- Drag cards between columns, or reorder them within a column (mouse; on touch screens change the column from the edit form)
- Create, edit and delete tasks with priority, assignee and due date
- REST API with input validation
- Database health check endpoint

## Stack

Next.js 15 (App Router) · React 19 · TypeScript · Tailwind CSS · shadcn/ui · react-dnd · Neon serverless Postgres

## Run locally

You need Node.js 18.18+, pnpm and a [Neon](https://neon.tech) Postgres database.

1. Install dependencies: `pnpm install`
2. Create `.env.local` with `DATABASE_URL=<your Neon connection string>`
3. In the Neon SQL editor, run `scripts/001-create-tasks-table.sql`, then `scripts/002-seed-sample-data.sql` (optional sample tasks)
4. Start the app: `pnpm dev`
5. Open http://localhost:3000/kanban-board (the app is served under `/kanban-board`)

## API

All paths are under `/kanban-board/api`.

| Method | Path | Purpose |
| --- | --- | --- |
| GET, POST | `/tasks` | List or create tasks |
| PUT, DELETE | `/tasks/:id` | Update or delete a task |
| PUT | `/tasks/reorder` | Save the order within a column |
| GET | `/health` | Check the database connection |

This is a demo: the API has no authentication.

## Checks

```bash
pnpm test
pnpm lint
pnpm build
```
