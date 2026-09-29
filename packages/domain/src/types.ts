export const moduleKeys = [
  "chat",
  "tracker",
  "docs",
  "inbox",
  "contacts",
  "planner"
] as const;

export type ModuleKey = (typeof moduleKeys)[number];

export const workspaceRoles = [
  "workspace_owner",
  "workspace_maintainer",
  "member",
  "guest",
  "service_account"
] as const;

export type WorkspaceRole = (typeof workspaceRoles)[number];

export type ISODateString = string;

export interface AuditFields {
  createdAt: ISODateString;
  updatedAt: ISODateString;
  createdBy: string;
}

export interface User extends AuditFields {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string;
  title?: string;
}

export interface WorkspaceBranding {
  logoText: string;
  accentColor: string;
  illustrationGradient: string;
}

export interface Workspace extends AuditFields {
  id: string;
  name: string;
  slug: string;
  invitePolicy: "invite_only" | "approved_domains" | "open_link";
  enabledModules: ModuleKey[];
  branding: WorkspaceBranding;
}

export interface WorkspaceMember extends AuditFields {
  id: string;
  workspaceId: string;
  userId: string;
  role: WorkspaceRole;
  autoJoined: boolean;
}

export interface Invite extends AuditFields {
  id: string;
  workspaceId: string;
  email: string;
  token: string;
  invitedBy: string;
  expiresAt: ISODateString;
  acceptedAt?: ISODateString;
}

export interface ObjectReference {
  id: string;
  workspaceId: string;
  module: ModuleKey | "workspace" | "auth" | "platform";
  objectType: string;
  title: string;
}

export interface ModuleDefinition {
  key: ModuleKey;
  label: string;
  description: string;
  navHref: string;
  permissions: string[];
}

export interface Channel extends AuditFields {
  id: string;
  workspaceId: string;
  name: string;
  kind: "public" | "private" | "dm" | "group_dm" | "activity";
  topic?: string;
  memberIds: string[];
  pinned: boolean;
  unreadCount: number;
  linkedObject?: ObjectReference;
}

export interface MessageReaction extends AuditFields {
  id: string;
  workspaceId: string;
  messageId: string;
  emoji: string;
  memberId: string;
}

export interface Message extends AuditFields {
  id: string;
  workspaceId: string;
  channelId: string;
  body: string;
  threadId?: string;
  mentions: string[];
  readByMemberIds: string[];
  reactions: MessageReaction[];
  clientMessageId?: string;
}

export interface Thread extends AuditFields {
  id: string;
  workspaceId: string;
  channelId: string;
  rootMessageId: string;
  replyCount: number;
  subscriberMemberIds: string[];
}

export interface Notification extends AuditFields {
  id: string;
  workspaceId: string;
  memberId: string;
  category: "all" | "issues" | "documents" | "direct_messages" | "messages";
  state: "unread" | "read" | "archived";
  title: string;
  snippet: string;
  object: ObjectReference;
  threadId?: string;
}

export interface NotificationPreference extends AuditFields {
  id: string;
  workspaceId: string;
  memberId: string;
  object?: ObjectReference;
  threadId?: string;
  subscribed: boolean;
}

export interface Project extends AuditFields {
  id: string;
  workspaceId: string;
  name: string;
  key: string;
  description: string;
  autoJoinNewMembers: boolean;
}

export interface IssueType extends AuditFields {
  id: string;
  workspaceId: string;
  projectId: string;
  name: string;
  icon: string;
}

export interface IssueStatus extends AuditFields {
  id: string;
  workspaceId: string;
  issueTypeId: string;
  name: string;
  category: "backlog" | "todo" | "in_progress" | "done";
  color: string;
}

export interface IssueLabel extends AuditFields {
  id: string;
  workspaceId: string;
  name: string;
  color: string;
}

export interface IssueComment extends AuditFields {
  id: string;
  workspaceId: string;
  issueId: string;
  body: string;
  mentions: string[];
}

export interface Issue extends AuditFields {
  id: string;
  workspaceId: string;
  projectId: string;
  issueTypeId: string;
  statusId: string;
  identifier: string;
  title: string;
  summary: string;
  priority: "low" | "medium" | "high" | "urgent";
  assigneeMemberId?: string;
  reporterMemberId: string;
  dueDate?: ISODateString;
  estimatePoints?: number;
  labelIds: string[];
  relationIds: string[];
}

export interface DocumentRevision extends AuditFields {
  id: string;
  workspaceId: string;
  documentId: string;
  version: number;
  content: string;
}

export interface DocumentComment extends AuditFields {
  id: string;
  workspaceId: string;
  documentId: string;
  body: string;
  anchorText?: string;
  resolvedAt?: ISODateString;
  mentions: string[];
}

export interface Document extends AuditFields {
  id: string;
  workspaceId: string;
  title: string;
  summary: string;
  folder?: string;
  revisionCount: number;
  inlineCommentCount: number;
  collaboratorMemberIds: string[];
  presenceMemberIds: string[];
}

export interface ActionItem extends AuditFields {
  id: string;
  workspaceId: string;
  ownerMemberId: string;
  title: string;
  status: "todo" | "scheduled" | "in_progress" | "done";
  scheduledFor?: ISODateString;
  reminderAt?: ISODateString;
  source?: ObjectReference;
}

export interface Company extends AuditFields {
  id: string;
  workspaceId: string;
  name: string;
  website?: string;
  domain?: string;
  notes?: string;
}

export interface Contact extends AuditFields {
  id: string;
  workspaceId: string;
  companyId?: string;
  name: string;
  email?: string;
  roleTitle?: string;
  notes?: string;
  kind: "internal" | "external";
}

export interface ObjectRelation extends AuditFields {
  id: string;
  workspaceId: string;
  from: ObjectReference;
  to: ObjectReference;
  type: "blocks" | "relates_to" | "customer_for" | "source_for" | "mentions";
}

export interface Activity extends AuditFields {
  id: string;
  workspaceId: string;
  actorMemberId: string;
  object: ObjectReference;
  type: "comment" | "status_change" | "assignment" | "mention" | "link" | "message";
  summary: string;
}

export interface Attachment extends AuditFields {
  id: string;
  workspaceId: string;
  object: ObjectReference;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
}

export interface Session extends AuditFields {
  id: string;
  userId: string;
  token: string;
  expiresAt: ISODateString;
}

export interface AuditLog extends AuditFields {
  id: string;
  workspaceId: string;
  actorMemberId: string;
  action: string;
  metadata: Record<string, string | number | boolean | null>;
}

export interface InboxSummary {
  unread: number;
  archived: number;
  directMessages: number;
}

export interface ChatSnapshot {
  channels: Channel[];
  messages: Message[];
  threads: Thread[];
}

export interface TrackerSnapshot {
  projects: Project[];
  issueTypes: IssueType[];
  statuses: IssueStatus[];
  labels: IssueLabel[];
  issues: Issue[];
  comments: IssueComment[];
}

export interface DocsSnapshot {
  documents: Document[];
  revisions: DocumentRevision[];
  comments: DocumentComment[];
}

export interface PlannerSnapshot {
  actionItems: ActionItem[];
}

export interface ContactsSnapshot {
  companies: Company[];
  contacts: Contact[];
}

export interface WorkspaceBootstrap {
  currentUser: User;
  workspace: Workspace;
  members: Array<WorkspaceMember & { user: User }>;
  modules: ModuleDefinition[];
  inbox: {
    summary: InboxSummary;
    notifications: Notification[];
    preferences: NotificationPreference[];
  };
  chat: ChatSnapshot;
  tracker: TrackerSnapshot;
  docs: DocsSnapshot;
  planner: PlannerSnapshot;
  contacts: ContactsSnapshot;
  relations: ObjectRelation[];
  activities: Activity[];
  attachments: Attachment[];
  auditLogs: AuditLog[];
}

export interface WorkspaceCollectionResponse {
  workspaces: Workspace[];
}

export interface HealthStatus {
  status: "ok";
  service: string;
  now: ISODateString;
}
