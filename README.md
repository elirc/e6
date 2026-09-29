# Workspace OS Demo

Multi-tenant team workspace platform scaffold built with:

- `Next.js 16`, `React 19`, `TypeScript`
- `Fastify 5` for the API
- `Socket.IO` for realtime chat and presence hooks
- `Prisma` schema targeting PostgreSQL
- npm workspaces for a modular monorepo layout

## What is implemented

This repo ships a runnable product foundation for the spec:

- multi-tenant workspace shell and onboarding landing page
- workspace/member/module/object/activity/notification core model
- module-oriented API slices for auth, workspaces, chat, inbox, tracker, docs, planner, contacts, and platform metadata
- cross-module bootstrap endpoint for fast workspace loading
- in-memory seeded data so the frontend is usable immediately
- websocket room join plus chat and doc presence events
- background worker scaffold for notifications/search/email style jobs
- Prisma schema covering the relational production model

## Monorepo structure

```text
apps/
  api/      Fastify API + Socket.IO gateway
  web/      Next.js workspace UI
  worker/   Background worker scaffold
packages/
  domain/   Shared TypeScript domain contracts
  db/       Prisma schema for PostgreSQL
```

## Run locally

1. Install dependencies

```bash
npm install
```

2. Start the full stack

```bash
npm run dev
```

3. Open the web app

```text
http://localhost:3000
```

The API runs on `http://localhost:4001`, and the frontend reads from `NEXT_PUBLIC_API_BASE_URL=http://localhost:4001/api`.

## Notes

- The current app uses a mock in-memory store for speed and demoability.
- The production data model is captured in [packages/db/prisma/schema.prisma](/c:/Users/Owner/Desktop/e6/packages/db/prisma/schema.prisma).
- The shared contracts live in [packages/domain/src/types.ts](/c:/Users/Owner/Desktop/e6/packages/domain/src/types.ts).
- The modular backend entry point is [apps/api/src/app.ts](/c:/Users/Owner/Desktop/e6/apps/api/src/app.ts).


## Learning course

Follow the [CRUD engineering course](astraupskill/README.md) for membership, relation validation, inbox projections, socket ownership, worked tests and verification limits.
