import { randomUUID } from "node:crypto";
import { StoreError } from "./store-error";
import type {
  ActionItem,
  Channel,
  Contact,
  Document,
  HealthStatus,
  InboxSummary,
  Issue,
  Notification,
  PlannerSnapshot,
  Project,
  Session,
  TrackerSnapshot,
  User,
  Workspace,
  WorkspaceBootstrap,
  WorkspaceCollectionResponse
} from "@workspace/domain";
import { createSeedState, makeObjectRef, type SeedState } from "./seed";

// Every count here must use the SAME scope as the notification list it
// summarises: this member, in this workspace. Scoping one and not the other is
// how a sidebar badge ends up disagreeing with the list it links to.
const deriveInboxSummary = (
  notifications: Notification[],
  workspaceId: string,
  memberId: string
): InboxSummary => {
  const mine = notifications.filter(
    (item) => item.workspaceId === workspaceId && item.memberId === memberId
  );
  return {
    unread: mine.filter((item) => item.state === "unread").length,
    archived: mine.filter((item) => item.state === "archived").length,
    directMessages: mine.filter((item) => item.category === "direct_messages").length
  };
};

const stamp = (createdBy: string, createdAt = new Date().toISOString()) => ({
  createdAt,
  updatedAt: createdAt,
  createdBy
});

export class MemoryStore {
  private state: SeedState;

  constructor(seedState: SeedState = createSeedState()) {
    this.state = seedState;
  }

  private requireMember(workspaceId: string, roles?: string[]) {
    const member = this.state.members.find(
      (candidate) => candidate.workspaceId === workspaceId && candidate.userId === this.state.currentUserId
    );
    if (!member) throw new StoreError("Workspace access denied", 403);
    if (roles && !roles.includes(member.role)) throw new StoreError("Workspace permission denied", 403);
    return member;
  }

  getHealth(): HealthStatus {
    return { status: "ok", service: "workspace-api", now: new Date().toISOString() };
  }

  getCurrentUser(): User {
    const user = this.state.users.find((candidate) => candidate.id === this.state.currentUserId);
    if (!user) {
      throw new Error("Current user not found");
    }
    return user;
  }

  getCurrentSession(): Session {
    return this.state.currentSession;
  }

  getWorkspace(workspaceId: string): Workspace {
    this.requireMember(workspaceId);
    const workspace = this.state.workspaces.find((candidate) => candidate.id === workspaceId);
    if (!workspace) {
      throw new Error(`Workspace ${workspaceId} not found`);
    }
    return workspace;
  }

  getCurrentMemberId(workspaceId: string): string {
    const member = this.state.members.find(
      (candidate) => candidate.workspaceId === workspaceId && candidate.userId === this.state.currentUserId
    );
    if (!member) {
      throw new StoreError("Current user is not a member of this workspace", 403);
    }
    return member.id;
  }

  listWorkspaces(): WorkspaceCollectionResponse {
    const memberWorkspaceIds = new Set(
      this.state.members.filter((member) => member.userId === this.state.currentUserId).map((member) => member.workspaceId)
    );
    return { workspaces: this.state.workspaces.filter((workspace) => memberWorkspaceIds.has(workspace.id)) };
  }

  createWorkspace(input: { name: string; slug: string }) {
    const createdAt = new Date().toISOString();
    const workspaceId = `ws_${randomUUID().slice(0, 8)}`;
    const workspace: Workspace = {
      id: workspaceId,
      name: input.name,
      slug: input.slug,
      invitePolicy: "invite_only",
      enabledModules: ["inbox", "chat", "tracker", "docs", "planner", "contacts"],
      branding: {
        logoText: input.name.slice(0, 2).toUpperCase(),
        accentColor: "#f97316",
        illustrationGradient: "linear-gradient(135deg, #f97316 0%, #111827 100%)"
      },
      ...stamp(this.state.currentUserId, createdAt)
    };
    this.state.workspaces.push(workspace);
    this.state.members.push({
      id: `member_${randomUUID().slice(0, 8)}`,
      workspaceId,
      userId: this.state.currentUserId,
      role: "workspace_owner",
      autoJoined: true,
      ...stamp(this.state.currentUserId, createdAt)
    });
    return workspace;
  }

  updateWorkspaceSettings(
    workspaceId: string,
    input: Partial<Pick<Workspace, "name" | "invitePolicy" | "enabledModules">>
  ) {
    this.requireMember(workspaceId, ["workspace_owner", "workspace_maintainer"]);
    const workspace = this.getWorkspace(workspaceId);
    Object.assign(workspace, input, { updatedAt: new Date().toISOString() });
    return workspace;
  }

  getWorkspaceBootstrap(workspaceId: string): WorkspaceBootstrap {
    const currentMemberId = this.getCurrentMemberId(workspaceId);
    return {
      currentUser: this.getCurrentUser(),
      workspace: this.getWorkspace(workspaceId),
      members: this.state.members
        .filter((member) => member.workspaceId === workspaceId)
        .map((member) => ({ ...member, user: this.state.users.find((user) => user.id === member.userId)! })),
      modules: this.state.modules,
      inbox: {
        summary: deriveInboxSummary(this.state.notifications, workspaceId, currentMemberId),
        notifications: this.state.notifications.filter((item) => item.workspaceId === workspaceId && item.memberId === currentMemberId),
        preferences: this.state.notificationPreferences.filter((item) => item.workspaceId === workspaceId && item.memberId === currentMemberId)
      },
      chat: {
        channels: this.state.channels.filter((item) => item.workspaceId === workspaceId),
        messages: this.state.messages.filter((item) => item.workspaceId === workspaceId),
        threads: this.state.threads.filter((item) => item.workspaceId === workspaceId)
      },
      tracker: this.getTrackerSnapshot(workspaceId),
      docs: {
        documents: this.state.documents.filter((item) => item.workspaceId === workspaceId),
        revisions: this.state.revisions.filter((item) => item.workspaceId === workspaceId),
        comments: this.state.documentComments.filter((item) => item.workspaceId === workspaceId)
      },
      planner: this.listActionItems(workspaceId),
      contacts: {
        companies: this.state.companies.filter((item) => item.workspaceId === workspaceId),
        contacts: this.state.contacts.filter((item) => item.workspaceId === workspaceId)
      },
      relations: this.state.relations.filter((item) => item.workspaceId === workspaceId),
      activities: this.state.activities.filter((item) => item.workspaceId === workspaceId),
      attachments: this.state.attachments.filter((item) => item.workspaceId === workspaceId),
      auditLogs: this.state.auditLogs.filter((item) => item.workspaceId === workspaceId)
    };
  }

  getModules() {
    return this.state.modules;
  }

  listChannels(workspaceId: string) {
    this.requireMember(workspaceId);
    return this.state.channels.filter((channel) => channel.workspaceId === workspaceId);
  }

  createChannel(workspaceId: string, input: { name: string; kind: Channel["kind"]; topic?: string }) {
    const memberIds = this.state.members.filter((member) => member.workspaceId === workspaceId).map((member) => member.id);
    const channel: Channel = {
      id: `channel_${randomUUID().slice(0, 8)}`,
      workspaceId,
      name: input.name,
      kind: input.kind,
      topic: input.topic,
      memberIds,
      pinned: false,
      unreadCount: 0,
      ...stamp(this.getCurrentMemberId(workspaceId))
    };
    this.state.channels.unshift(channel);
    return channel;
  }

  listMessages(workspaceId: string, channelId: string) {
    this.requireMember(workspaceId);
    return this.state.messages.filter((message) => message.workspaceId === workspaceId && message.channelId === channelId);
  }

  createMessage(
    workspaceId: string,
    channelId: string,
    input: { body: string; mentions?: string[]; clientMessageId?: string; threadId?: string }
  ) {
    const existing = input.clientMessageId
      ? this.state.messages.find(
          (message) =>
            message.workspaceId === workspaceId &&
            message.channelId === channelId &&
            message.clientMessageId === input.clientMessageId
        )
      : undefined;

    if (existing) {
      return existing;
    }

    const memberId = this.getCurrentMemberId(workspaceId);
    const channel = this.state.channels.find((candidate) => candidate.id === channelId && candidate.workspaceId === workspaceId);
    if (!channel) throw new StoreError("Channel not found", 404);
    const message = {
      id: `message_${randomUUID().slice(0, 8)}`,
      workspaceId,
      channelId,
      body: input.body,
      threadId: input.threadId,
      mentions: input.mentions ?? [],
      readByMemberIds: [memberId],
      reactions: [],
      clientMessageId: input.clientMessageId,
      ...stamp(memberId)
    };
    this.state.messages.push(message);
    channel.unreadCount += 1;
    channel.updatedAt = new Date().toISOString();
    this.state.activities.unshift({
      id: `activity_${randomUUID().slice(0, 8)}`,
      workspaceId,
      actorMemberId: memberId,
      object: makeObjectRef(workspaceId, "chat", "channel", channelId, channel.name),
      type: "message",
      summary: `Posted in ${channel.name}.`,
      ...stamp(memberId)
    });
    return message;
  }

  addReaction(workspaceId: string, messageId: string, emoji: string) {
    const message = this.state.messages.find((candidate) => candidate.workspaceId === workspaceId && candidate.id === messageId);
    if (!message) {
      throw new Error(`Message ${messageId} not found`);
    }
    const memberId = this.getCurrentMemberId(workspaceId);
    if (!message.reactions.some((reaction) => reaction.memberId === memberId && reaction.emoji === emoji)) {
      message.reactions.push({
        id: `reaction_${randomUUID().slice(0, 8)}`,
        workspaceId,
        messageId,
        emoji,
        memberId,
        ...stamp(memberId)
      });
      message.updatedAt = new Date().toISOString();
    }
    return message;
  }

  listNotifications(workspaceId: string, filter?: { state?: Notification["state"]; category?: Notification["category"] }) {
    const memberId = this.getCurrentMemberId(workspaceId);
    return this.state.notifications.filter((item) => {
      if (item.workspaceId !== workspaceId || item.memberId !== memberId) {
        return false;
      }
      if (filter?.state && item.state !== filter.state) {
        return false;
      }
      if (filter?.category && filter.category !== "all" && item.category !== filter.category) {
        return false;
      }
      return true;
    });
  }

  updateNotification(workspaceId: string, notificationId: string, state: Notification["state"]) {
    const memberId = this.getCurrentMemberId(workspaceId);
    const notification = this.state.notifications.find(
      (item) => item.workspaceId === workspaceId && item.id === notificationId && item.memberId === memberId
    );
    if (!notification) {
      throw new StoreError("Notification not found", 404);
    }
    notification.state = state;
    notification.updatedAt = new Date().toISOString();
    return notification;
  }

  listProjects(workspaceId: string) {
    this.requireMember(workspaceId);
    return this.state.projects.filter((project) => project.workspaceId === workspaceId);
  }

  createProject(workspaceId: string, input: Pick<Project, "name" | "key" | "description" | "autoJoinNewMembers">) {
    this.requireMember(workspaceId, ["workspace_owner", "workspace_maintainer"]);
    const project: Project = {
      id: `project_${randomUUID().slice(0, 8)}`,
      workspaceId,
      ...input,
      ...stamp(this.getCurrentMemberId(workspaceId))
    };
    this.state.projects.unshift(project);
    return project;
  }

  listIssues(workspaceId: string) {
    this.requireMember(workspaceId);
    return this.state.issues.filter((issue) => issue.workspaceId === workspaceId);
  }

  createIssue(
    workspaceId: string,
    input: Pick<Issue, "projectId" | "issueTypeId" | "statusId" | "title" | "summary" | "priority" | "labelIds"> &
      Partial<Pick<Issue, "assigneeMemberId" | "dueDate" | "estimatePoints">>
  ) {
    const currentMemberId = this.getCurrentMemberId(workspaceId);
    const project = this.state.projects.find((candidate) => candidate.id === input.projectId);
    if (!project || project.workspaceId !== workspaceId) throw new StoreError("Project not found", 404);
    const issueType = this.state.issueTypes.find((candidate) => candidate.id === input.issueTypeId && candidate.workspaceId === workspaceId && candidate.projectId === input.projectId);
    if (!issueType) throw new StoreError("Issue type not found", 404);
    const status = this.state.statuses.find((candidate) => candidate.id === input.statusId && candidate.workspaceId === workspaceId && candidate.issueTypeId === input.issueTypeId);
    if (!status) throw new StoreError("Status not found", 404);
    if (input.assigneeMemberId && !this.state.members.some((member) => member.id === input.assigneeMemberId && member.workspaceId === workspaceId)) throw new StoreError("Assignee not found", 404);
    if (input.labelIds.some((labelId) => !this.state.labels.some((label) => label.id === labelId && label.workspaceId === workspaceId))) throw new StoreError("Label not found", 404);
    const issueNumber = this.state.issues.filter((issue) => issue.projectId === input.projectId).length + 1;
    const issue: Issue = {
      id: `issue_${randomUUID().slice(0, 8)}`,
      workspaceId,
      projectId: input.projectId,
      issueTypeId: input.issueTypeId,
      statusId: input.statusId,
      identifier: `${project?.key ?? "ISS"}-${issueNumber}`,
      title: input.title,
      summary: input.summary,
      priority: input.priority,
      assigneeMemberId: input.assigneeMemberId,
      reporterMemberId: currentMemberId,
      dueDate: input.dueDate,
      estimatePoints: input.estimatePoints,
      labelIds: input.labelIds,
      relationIds: [],
      ...stamp(currentMemberId)
    };
    this.state.issues.unshift(issue);
    this.ensureActionItemForIssue(issue);
    return issue;
  }

  updateIssue(
    workspaceId: string,
    issueId: string,
    input: Partial<Pick<Issue, "statusId" | "assigneeMemberId" | "title" | "summary">>
  ) {
    this.requireMember(workspaceId);
    const issue = this.state.issues.find((candidate) => candidate.workspaceId === workspaceId && candidate.id === issueId);
    if (!issue) {
      throw new StoreError("Issue not found", 404);
    }
    if (input.assigneeMemberId && !this.state.members.some((member) => member.id === input.assigneeMemberId && member.workspaceId === workspaceId)) throw new StoreError("Assignee not found", 404);
    if (input.statusId !== undefined && !this.state.statuses.some((status) => status.id === input.statusId && status.workspaceId === workspaceId && status.issueTypeId === issue.issueTypeId)) throw new StoreError("Status not found", 404);
    Object.assign(issue, input, { updatedAt: new Date().toISOString() });
    this.ensureActionItemForIssue(issue);
    return issue;
  }

  private ensureActionItemForIssue(issue: Issue) {
    if (!issue.assigneeMemberId) {
      return;
    }
    const status = this.state.statuses.find((candidate) => candidate.id === issue.statusId);
    if (!status || status.category !== "todo") {
      return;
    }
    const existing = this.state.actionItems.find(
      (item) =>
        item.workspaceId === issue.workspaceId &&
        item.ownerMemberId === issue.assigneeMemberId &&
        item.source?.id === issue.id
    );
    if (existing) {
      existing.updatedAt = new Date().toISOString();
      return;
    }
    this.state.actionItems.unshift({
      id: `action_item_${randomUUID().slice(0, 8)}`,
      workspaceId: issue.workspaceId,
      ownerMemberId: issue.assigneeMemberId,
      title: `Follow up on ${issue.identifier}: ${issue.title}`,
      status: "todo",
      source: makeObjectRef(issue.workspaceId, "tracker", "issue", issue.id, issue.title),
      ...stamp(this.getCurrentMemberId(issue.workspaceId))
    });
  }

  getTrackerSnapshot(workspaceId: string): TrackerSnapshot {
    return {
      projects: this.listProjects(workspaceId),
      issueTypes: this.state.issueTypes.filter((item) => item.workspaceId === workspaceId),
      statuses: this.state.statuses.filter((item) => item.workspaceId === workspaceId),
      labels: this.state.labels.filter((item) => item.workspaceId === workspaceId),
      issues: this.listIssues(workspaceId),
      comments: this.state.issueComments.filter((item) => item.workspaceId === workspaceId)
    };
  }

  listDocuments(workspaceId: string) {
    return this.state.documents.filter((document) => document.workspaceId === workspaceId);
  }

  createDocument(workspaceId: string, input: Pick<Document, "title" | "summary" | "folder">) {
    const memberId = this.getCurrentMemberId(workspaceId);
    const document: Document = {
      id: `doc_${randomUUID().slice(0, 8)}`,
      workspaceId,
      title: input.title,
      summary: input.summary,
      folder: input.folder,
      revisionCount: 1,
      inlineCommentCount: 0,
      collaboratorMemberIds: [memberId],
      presenceMemberIds: [memberId],
      ...stamp(memberId)
    };
    this.state.documents.unshift(document);
    this.state.revisions.unshift({
      id: `revision_${randomUUID().slice(0, 8)}`,
      workspaceId,
      documentId: document.id,
      version: 1,
      content: input.summary,
      ...stamp(memberId)
    });
    return document;
  }

  listDocumentRevisions(workspaceId: string, documentId: string) {
    return this.state.revisions.filter((item) => item.workspaceId === workspaceId && item.documentId === documentId);
  }

  listActionItems(workspaceId: string): PlannerSnapshot {
    return {
      actionItems: this.state.actionItems.filter((item) => item.workspaceId === workspaceId)
    };
  }

  createActionItem(
    workspaceId: string,
    input: Pick<ActionItem, "title" | "status"> & Partial<Pick<ActionItem, "scheduledFor" | "reminderAt" | "source">>
  ) {
    const memberId = this.getCurrentMemberId(workspaceId);
    const actionItem: ActionItem = {
      id: `action_item_${randomUUID().slice(0, 8)}`,
      workspaceId,
      ownerMemberId: memberId,
      title: input.title,
      status: input.status,
      scheduledFor: input.scheduledFor,
      reminderAt: input.reminderAt,
      source: input.source,
      ...stamp(memberId)
    };
    this.state.actionItems.unshift(actionItem);
    return actionItem;
  }

  updateActionItem(
    workspaceId: string,
    actionItemId: string,
    input: Partial<Pick<ActionItem, "status" | "scheduledFor" | "reminderAt">>
  ) {
    const actionItem = this.state.actionItems.find(
      (candidate) => candidate.workspaceId === workspaceId && candidate.id === actionItemId
    );
    if (!actionItem) {
      throw new Error(`Action item ${actionItemId} not found`);
    }
    Object.assign(actionItem, input, { updatedAt: new Date().toISOString() });
    return actionItem;
  }

  listContacts(workspaceId: string) {
    return {
      contacts: this.state.contacts.filter((item) => item.workspaceId === workspaceId),
      companies: this.state.companies.filter((item) => item.workspaceId === workspaceId)
    };
  }

  createContact(
    workspaceId: string,
    input: Pick<Contact, "name" | "kind"> & Partial<Pick<Contact, "email" | "roleTitle" | "notes" | "companyId">>
  ) {
    const contact: Contact = {
      id: `contact_${randomUUID().slice(0, 8)}`,
      workspaceId,
      name: input.name,
      kind: input.kind,
      email: input.email,
      roleTitle: input.roleTitle,
      notes: input.notes,
      companyId: input.companyId,
      ...stamp(this.getCurrentMemberId(workspaceId))
    };
    this.state.contacts.unshift(contact);
    return contact;
  }

  createCompany(
    workspaceId: string,
    input: { name: string; website?: string; domain?: string; notes?: string }
  ) {
    const company = {
      id: `company_${randomUUID().slice(0, 8)}`,
      workspaceId,
      ...input,
      ...stamp(this.getCurrentMemberId(workspaceId))
    };
    this.state.companies.unshift(company);
    return company;
  }

  listActivities(workspaceId: string) {
    return this.state.activities.filter((item) => item.workspaceId === workspaceId);
  }

  listRelations(workspaceId: string) {
    return this.state.relations.filter((item) => item.workspaceId === workspaceId);
  }
}

export const store = new MemoryStore();

export const createMemoryStore = (seedState?: SeedState) => new MemoryStore(seedState);
