import type { PropsWithChildren } from "react";
import type { WorkspaceBootstrap } from "@workspace/domain";
import Link from "next/link";

type WorkspaceShellProps = PropsWithChildren<{
  active: "overview" | "inbox" | "chat" | "tracker" | "docs" | "planner" | "contacts";
  bootstrap: WorkspaceBootstrap;
}>;

const navOrder: Array<{ key: WorkspaceShellProps["active"]; label: string; href: (workspaceId: string) => string }> = [
  { key: "overview", label: "Overview", href: (workspaceId) => `/workspace/${workspaceId}` },
  { key: "inbox", label: "Inbox", href: (workspaceId) => `/workspace/${workspaceId}/inbox` },
  { key: "chat", label: "Chat", href: (workspaceId) => `/workspace/${workspaceId}/chat` },
  { key: "tracker", label: "Tracker", href: (workspaceId) => `/workspace/${workspaceId}/tracker` },
  { key: "docs", label: "Docs", href: (workspaceId) => `/workspace/${workspaceId}/docs` },
  { key: "planner", label: "Planner", href: (workspaceId) => `/workspace/${workspaceId}/planner` },
  { key: "contacts", label: "Contacts", href: (workspaceId) => `/workspace/${workspaceId}/contacts` }
];

export function WorkspaceShell({ active, bootstrap, children }: WorkspaceShellProps) {
  const { workspace, currentUser, inbox, modules } = bootstrap;
  const moduleDescriptions = new Map(modules.map((module) => [module.key, module.description]));

  return (
    <div className="workspace-shell">
      <aside className="workspace-sidebar">
        <div className="workspace-brand" style={{ background: workspace.branding.illustrationGradient }}>
          <span>{workspace.branding.logoText}</span>
          <div>
            <strong>{workspace.name}</strong>
            <small>{workspace.slug}</small>
          </div>
        </div>

        <nav className="workspace-nav">
          {navOrder.map((item) => (
            <Link
              key={item.key}
              href={item.href(workspace.id)}
              className={item.key === active ? "workspace-nav__item is-active" : "workspace-nav__item"}
            >
              <span>{item.label}</span>
              {item.key === "inbox" ? <small>{inbox.summary.unread}</small> : null}
            </Link>
          ))}
        </nav>

        <div className="workspace-sidebar__foot">
          <p className="eyebrow">Modules</p>
          {modules.map((module) => (
            <div key={module.key} className="module-chip">
              <strong>{module.label}</strong>
              <span>{moduleDescriptions.get(module.key)}</span>
            </div>
          ))}
        </div>
      </aside>

      <main className="workspace-main">
        <header className="workspace-topbar">
          <div>
            <p className="eyebrow">Workspace Operating System</p>
            <h1>{workspace.name}</h1>
          </div>
          <div className="workspace-user">
            <div>
              <strong>{currentUser.name}</strong>
              <span>{currentUser.email}</span>
            </div>
          </div>
        </header>
        {children}
      </main>
    </div>
  );
}
