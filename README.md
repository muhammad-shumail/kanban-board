# Kanban Board

A drag-and-drop task board built with Next.js and TypeScript. Tasks are saved in your browser, so there is nothing to set up.

## Features

- Three columns: To Do, In Progress, Done
- Drag cards between columns, or reorder them within a column (mouse; on touch screens change the column from the edit menu)
- Create, edit and delete tasks with priority, assignee and due date
- Saved in `localStorage`, and kept in step between open tabs
- Starts with sample tasks on the first visit; a board you empty stays empty

## Stack

Next.js 15 (App Router) · React 19 · TypeScript · Tailwind CSS · shadcn/ui · react-dnd

## Run locally

You need Node.js 18.18+ and pnpm.

```bash
pnpm install
pnpm dev
```

Open http://localhost:3000/kanban-board (the app is served under `/kanban-board`).

## Checks

```bash
pnpm test
pnpm lint
pnpm build
```

## Limits

Your board stays in one browser: it does not sync between devices, and clearing site data removes it. An earlier version stored tasks in Postgres; it is in the Git history.
