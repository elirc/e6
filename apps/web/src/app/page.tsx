import Link from "next/link";
import { getPlatformStatus, getWorkspaces } from "@/lib/api";

export default async function HomePage() {
  const [{ workspaces }, status] = await Promise.all([getWorkspaces(), getPlatformStatus()]);
  const primaryWorkspace = workspaces[0];

  return (
    <main className="landing-page">
      <section className="hero">
        <p className="eyebrow">Multi-Tenant Team Workspace Platform</p>
        <h1>One operating system for chat, docs, tracker, inbox, planner, and extensible business modules.</h1>
        <p className="hero-copy">
          This build ships a modular Next.js workspace shell, a Fastify API, Socket.IO realtime hooks, and a production-ready
          relational schema shaped around workspace, member, module, object, activity, and notification.
        </p>
        <div className="hero-actions">
          {primaryWorkspace ? <Link href={`/workspace/${primaryWorkspace.id}`}>Open demo workspace</Link> : null}
          <span>{status.status.status.toUpperCase()} API</span>
        </div>
      </section>

      <section className="landing-grid">
        <article className="section-card">
          <p className="eyebrow">Built Modules</p>
          <h2>Workspace shell</h2>
          <ul className="simple-list">
            <li>Inbox with filtered notifications and unread counts</li>
            <li>Chat channels, DMs, reactions, and linked conversations</li>
            <li>Tracker list and board-ready issue grouping</li>
            <li>Docs, planner, contacts, activity, and object relations</li>
          </ul>
        </article>

        <article className="section-card">
          <p className="eyebrow">Architecture</p>
          <h2>Service-ready foundation</h2>
          <ul className="simple-list">
            <li>Next.js 16 + React 19 frontend</li>
            <li>Fastify 5 API with module route slices</li>
            <li>Socket.IO realtime gateway for chat and presence</li>
            <li>Prisma/PostgreSQL schema covering the core product model</li>
          </ul>
        </article>
      </section>
    </main>
  );
}
