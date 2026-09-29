import { SectionCard } from "@/components/section-card";
import { WorkspaceShell } from "@/components/workspace-shell";
import { getWorkspaceBootstrap } from "@/lib/api";

export default async function ChatPage({ params }: { params: Promise<{ workspaceId: string }> }) {
  const { workspaceId } = await params;
  const bootstrap = await getWorkspaceBootstrap(workspaceId);

  return (
    <WorkspaceShell active="chat" bootstrap={bootstrap}>
      <section className="workspace-grid">
        <SectionCard title="Channels" eyebrow="Chat">
          <div className="stack-list">
            {bootstrap.chat.channels.map((channel) => (
              <article key={channel.id} className="stack-row">
                <strong>
                  {channel.kind === "dm" ? "DM" : "#"} {channel.name}
                </strong>
                <span>{channel.topic ?? `${channel.unreadCount} unread`}</span>
              </article>
            ))}
          </div>
        </SectionCard>

        <SectionCard title="Recent messages" eyebrow="Conversation">
          <div className="stack-list">
            {bootstrap.chat.messages.map((message) => (
              <article key={message.id} className="message-card">
                <strong>{message.body}</strong>
                <span>
                  {message.reactions.length} reactions, {message.readByMemberIds.length} reads
                </span>
              </article>
            ))}
          </div>
        </SectionCard>
      </section>
    </WorkspaceShell>
  );
}
