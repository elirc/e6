import type {
  ActionItem,
  Activity,
  Attachment,
  Channel,
  Company,
  Contact,
  Document,
  DocumentComment,
  DocumentRevision,
  Invite,
  Issue,
  IssueComment,
  IssueLabel,
  IssueStatus,
  IssueType,
  Message,
  ModuleDefinition,
  Notification,
  NotificationPreference,
  ObjectReference,
  ObjectRelation,
  Project,
  Session,
  Thread,
  User,
  Workspace,
  WorkspaceMember
} from "@workspace/domain";

export type SeedState = {
  currentUserId: string;
  currentSession: Session;
  users: User[];
  workspaces: Workspace[];
  members: WorkspaceMember[];
  invites: Invite[];
  modules: ModuleDefinition[];
  channels: Channel[];
  messages: Message[];
  threads: Thread[];
  notifications: Notification[];
  notificationPreferences: NotificationPreference[];
  projects: Project[];
  issueTypes: IssueType[];
  statuses: IssueStatus[];
  labels: IssueLabel[];
  issues: Issue[];
  issueComments: IssueComment[];
  documents: Document[];
  revisions: DocumentRevision[];
  documentComments: DocumentComment[];
  actionItems: ActionItem[];
  companies: Company[];
  contacts: Contact[];
  relations: ObjectRelation[];
  activities: Activity[];
  attachments: Attachment[];
  auditLogs: Array<{
    id: string;
    workspaceId: string;
    actorMemberId: string;
    action: string;
    metadata: Record<string, string | number | boolean | null>;
    createdAt: string;
    updatedAt: string;
    createdBy: string;
  }>;
};

const at = (day: number, hour = 9, minute = 0) => new Date(Date.UTC(2026, 2, day, hour, minute)).toISOString();

const stamp = (createdBy: string, createdAt: string) => ({
  createdAt,
  updatedAt: createdAt,
  createdBy
});

export const makeObjectRef = (
  workspaceId: string,
  module: ObjectReference["module"],
  objectType: string,
  id: string,
  title: string
): ObjectReference => ({
  workspaceId,
  module,
  objectType,
  id,
  title
});

const modules: ModuleDefinition[] = [
  {
    key: "inbox",
    label: "Inbox",
    description: "Actionable notifications grouped by work object.",
    navHref: "/inbox",
    permissions: ["notifications:read", "notifications:update"]
  },
  {
    key: "chat",
    label: "Chat",
    description: "Channels, DMs, threads, and work-linked conversation.",
    navHref: "/chat",
    permissions: ["messages:read", "messages:write"]
  },
  {
    key: "tracker",
    label: "Tracker",
    description: "Projects, issues, workflows, and board views.",
    navHref: "/tracker",
    permissions: ["issues:read", "issues:write"]
  },
  {
    key: "docs",
    label: "Docs",
    description: "Collaborative documents with comments and revisions.",
    navHref: "/docs",
    permissions: ["documents:read", "documents:write"]
  },
  {
    key: "planner",
    label: "Planner",
    description: "Personal planning, reminders, and action items.",
    navHref: "/planner",
    permissions: ["planner:read", "planner:write"]
  },
  {
    key: "contacts",
    label: "Contacts",
    description: "Internal and external relationship records.",
    navHref: "/contacts",
    permissions: ["contacts:read", "contacts:write"]
  }
];

export const createSeedState = (): SeedState => {
  const workspaceId = "ws_northstar";
  const users: User[] = [
    {
      id: "user_maya",
      name: "Maya Patel",
      email: "maya@northstar.app",
      title: "Workspace Owner",
      avatarUrl: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=120&q=80",
      ...stamp("user_maya", at(1, 8))
    },
    {
      id: "user_jordan",
      name: "Jordan Lee",
      email: "jordan@northstar.app",
      title: "Engineering Manager",
      avatarUrl: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=120&q=80",
      ...stamp("user_maya", at(1, 8, 10))
    },
    {
      id: "user_arun",
      name: "Arun Singh",
      email: "arun@northstar.app",
      title: "Product Designer",
      avatarUrl: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=120&q=80",
      ...stamp("user_maya", at(1, 8, 20))
    },
    {
      id: "user_zoe",
      name: "Zoe Carter",
      email: "zoe@acmehealth.com",
      title: "Customer Lead",
      avatarUrl: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=120&q=80",
      ...stamp("user_maya", at(3, 8))
    }
  ];

  const workspace: Workspace = {
    id: workspaceId,
    name: "Northstar Ops",
    slug: "northstar-ops",
    invitePolicy: "invite_only",
    enabledModules: ["inbox", "chat", "tracker", "docs", "planner", "contacts"],
    branding: {
      logoText: "NO",
      accentColor: "#f97316",
      illustrationGradient: "linear-gradient(135deg, #f97316 0%, #111827 100%)"
    },
    ...stamp("user_maya", at(1, 8))
  };

  const members: WorkspaceMember[] = [
    {
      id: "member_maya",
      workspaceId,
      userId: "user_maya",
      role: "workspace_owner",
      autoJoined: true,
      ...stamp("user_maya", at(1, 8))
    },
    {
      id: "member_jordan",
      workspaceId,
      userId: "user_jordan",
      role: "workspace_maintainer",
      autoJoined: true,
      ...stamp("user_maya", at(1, 8, 10))
    },
    {
      id: "member_arun",
      workspaceId,
      userId: "user_arun",
      role: "member",
      autoJoined: false,
      ...stamp("user_maya", at(1, 9))
    },
    {
      id: "member_zoe",
      workspaceId,
      userId: "user_zoe",
      role: "guest",
      autoJoined: false,
      ...stamp("user_maya", at(5, 10))
    }
  ];

  const projects: Project[] = [
    {
      id: "project_launchpad",
      workspaceId,
      name: "Launchpad",
      key: "LP",
      description: "Cross-functional launch plan for the workspace platform.",
      autoJoinNewMembers: false,
      ...stamp("member_maya", at(2, 8))
    },
    {
      id: "project_crm",
      workspaceId,
      name: "CRM Module",
      key: "CRM",
      description: "Future-ready CRM expansion built on the same object graph.",
      autoJoinNewMembers: true,
      ...stamp("member_jordan", at(2, 9))
    }
  ];

  const issueTypes: IssueType[] = [
    { id: "issue_type_feature", workspaceId, projectId: "project_launchpad", name: "Feature", icon: "Spark", ...stamp("member_maya", at(2, 9, 30)) },
    { id: "issue_type_bug", workspaceId, projectId: "project_launchpad", name: "Bug", icon: "Bug", ...stamp("member_maya", at(2, 9, 40)) }
  ];

  const statuses: IssueStatus[] = [
    { id: "status_backlog", workspaceId, issueTypeId: "issue_type_feature", name: "Backlog", category: "backlog", color: "#94a3b8", ...stamp("member_maya", at(2, 10)) },
    { id: "status_todo", workspaceId, issueTypeId: "issue_type_feature", name: "Todo", category: "todo", color: "#f97316", ...stamp("member_maya", at(2, 10, 5)) },
    { id: "status_progress", workspaceId, issueTypeId: "issue_type_feature", name: "In Progress", category: "in_progress", color: "#0ea5e9", ...stamp("member_maya", at(2, 10, 10)) },
    { id: "status_done", workspaceId, issueTypeId: "issue_type_feature", name: "Done", category: "done", color: "#22c55e", ...stamp("member_maya", at(2, 10, 15)) }
  ];

  const labels: IssueLabel[] = [
    { id: "label_realtime", workspaceId, name: "Realtime", color: "#0ea5e9", ...stamp("member_maya", at(2, 10, 20)) },
    { id: "label_security", workspaceId, name: "Security", color: "#ef4444", ...stamp("member_jordan", at(2, 10, 25)) },
    { id: "label_customer", workspaceId, name: "Customer", color: "#8b5cf6", ...stamp("member_arun", at(2, 10, 30)) }
  ];

  const issues: Issue[] = [
    {
      id: "issue_socket_auth",
      workspaceId,
      projectId: "project_launchpad",
      issueTypeId: "issue_type_feature",
      statusId: "status_progress",
      identifier: "LP-12",
      title: "Per-workspace socket auth handshake",
      summary: "Validate membership before joining realtime rooms.",
      priority: "high",
      assigneeMemberId: "member_jordan",
      reporterMemberId: "member_maya",
      dueDate: at(24, 18),
      estimatePoints: 5,
      labelIds: ["label_realtime", "label_security"],
      relationIds: ["relation_issue_doc_socket"],
      ...stamp("member_maya", at(8, 9))
    },
    {
      id: "issue_doc_presence",
      workspaceId,
      projectId: "project_launchpad",
      issueTypeId: "issue_type_feature",
      statusId: "status_todo",
      identifier: "LP-14",
      title: "Collaborative doc cursor presence",
      summary: "Show active collaborator cursors in shared docs.",
      priority: "medium",
      assigneeMemberId: "member_arun",
      reporterMemberId: "member_jordan",
      dueDate: at(27, 18),
      estimatePoints: 3,
      labelIds: ["label_realtime"],
      relationIds: ["relation_issue_doc_socket"],
      ...stamp("member_jordan", at(10, 12))
    },
    {
      id: "issue_unread_drift",
      workspaceId,
      projectId: "project_launchpad",
      issueTypeId: "issue_type_bug",
      statusId: "status_backlog",
      identifier: "LP-18",
      title: "Unread counts drift after reconnection",
      summary: "Reconcile cached notification state after network recovery.",
      priority: "urgent",
      assigneeMemberId: "member_jordan",
      reporterMemberId: "member_maya",
      labelIds: ["label_realtime"],
      relationIds: [],
      ...stamp("member_maya", at(12, 10))
    },
    {
      id: "issue_contact_linking",
      workspaceId,
      projectId: "project_crm",
      issueTypeId: "issue_type_feature",
      statusId: "status_todo",
      identifier: "CRM-2",
      title: "Connect customer contacts to issues",
      summary: "Add a relation picker between tracker issues and CRM records.",
      priority: "medium",
      assigneeMemberId: "member_arun",
      reporterMemberId: "member_zoe",
      labelIds: ["label_customer"],
      relationIds: ["relation_issue_contact"],
      ...stamp("member_zoe", at(13, 16, 30))
    }
  ];

  const issueComments: IssueComment[] = [
    {
      id: "issue_comment_1",
      workspaceId,
      issueId: "issue_socket_auth",
      body: "We should treat the socket join like any other permission boundary and audit failures.",
      mentions: ["member_jordan"],
      ...stamp("member_maya", at(15, 10))
    },
    {
      id: "issue_comment_2",
      workspaceId,
      issueId: "issue_doc_presence",
      body: "Cursor rendering can reuse the same presence payload as chat typing indicators.",
      mentions: ["member_arun"],
      ...stamp("member_jordan", at(15, 12))
    }
  ];

  const documents: Document[] = [
    {
      id: "doc_architecture",
      workspaceId,
      title: "Workspace OS architecture",
      summary: "Service boundaries, tenancy rules, and module registration design.",
      folder: "Strategy",
      revisionCount: 6,
      inlineCommentCount: 3,
      collaboratorMemberIds: ["member_maya", "member_jordan", "member_arun"],
      presenceMemberIds: ["member_maya", "member_arun"],
      ...stamp("member_maya", at(6, 8))
    },
    {
      id: "doc_realtime",
      workspaceId,
      title: "Realtime collaboration checklist",
      summary: "Reconnect handling, optimistic updates, and dedupe keys.",
      folder: "Engineering",
      revisionCount: 4,
      inlineCommentCount: 2,
      collaboratorMemberIds: ["member_jordan", "member_arun"],
      presenceMemberIds: ["member_jordan"],
      ...stamp("member_jordan", at(7, 11))
    },
    {
      id: "doc_customer_rollout",
      workspaceId,
      title: "Acme Health rollout notes",
      summary: "Customer planning notes and linked deliverables.",
      folder: "Customer",
      revisionCount: 2,
      inlineCommentCount: 1,
      collaboratorMemberIds: ["member_maya", "member_zoe"],
      presenceMemberIds: [],
      ...stamp("member_zoe", at(11, 9))
    }
  ];

  const revisions: DocumentRevision[] = [
    {
      id: "revision_architecture_6",
      workspaceId,
      documentId: "doc_architecture",
      version: 6,
      content: "Updated the module lifecycle and cross-object relation rules.",
      ...stamp("member_maya", at(15, 9, 30))
    },
    {
      id: "revision_realtime_4",
      workspaceId,
      documentId: "doc_realtime",
      version: 4,
      content: "Added message dedupe keys and offline reconciliation notes.",
      ...stamp("member_jordan", at(16, 8, 30))
    },
    {
      id: "revision_rollout_2",
      workspaceId,
      documentId: "doc_customer_rollout",
      version: 2,
      content: "Linked action items to the customer rollout checklist.",
      ...stamp("member_zoe", at(16, 10, 15))
    }
  ];

  const documentComments: DocumentComment[] = [
    {
      id: "doc_comment_1",
      workspaceId,
      documentId: "doc_architecture",
      body: "Let's reject relation loops at the API boundary, not only in the UI.",
      anchorText: "object_relations",
      mentions: ["member_jordan"],
      ...stamp("member_arun", at(16, 11))
    },
    {
      id: "doc_comment_2",
      workspaceId,
      documentId: "doc_realtime",
      body: "We need a cursor timeout if a client disappears without a final leave event.",
      anchorText: "presence",
      mentions: ["member_maya"],
      ...stamp("member_jordan", at(16, 12))
    }
  ];

  const companies: Company[] = [
    {
      id: "company_acme",
      workspaceId,
      name: "Acme Health",
      website: "https://acmehealth.example",
      domain: "acmehealth.com",
      notes: "Pilot customer for the workspace operating system rollout.",
      ...stamp("member_zoe", at(10, 8))
    }
  ];

  const contacts: Contact[] = [
    {
      id: "contact_zoe",
      workspaceId,
      companyId: "company_acme",
      name: "Zoe Carter",
      email: "zoe@acmehealth.com",
      roleTitle: "Transformation Lead",
      notes: "Primary stakeholder for rollout readiness.",
      kind: "external",
      ...stamp("member_zoe", at(10, 8, 30))
    },
    {
      id: "contact_arun",
      workspaceId,
      name: "Arun Singh",
      email: "arun@northstar.app",
      roleTitle: "Product Designer",
      notes: "Internal design partner for docs and planner experiences.",
      kind: "internal",
      ...stamp("member_maya", at(10, 8, 45))
    }
  ];

  const actionItems: ActionItem[] = [
    {
      id: "action_item_doc_presence",
      workspaceId,
      ownerMemberId: "member_arun",
      title: "Design cursor chips for collaborative docs",
      status: "scheduled",
      scheduledFor: at(21, 17),
      reminderAt: at(21, 15),
      source: makeObjectRef(workspaceId, "tracker", "issue", "issue_doc_presence", "Collaborative doc cursor presence"),
      ...stamp("member_jordan", at(16, 13))
    },
    {
      id: "action_item_socket_auth",
      workspaceId,
      ownerMemberId: "member_jordan",
      title: "Review socket auth middleware and audit logging",
      status: "in_progress",
      scheduledFor: at(20, 16),
      source: makeObjectRef(workspaceId, "tracker", "issue", "issue_socket_auth", "Per-workspace socket auth handshake"),
      ...stamp("member_maya", at(16, 13, 30))
    },
    {
      id: "action_item_rollout",
      workspaceId,
      ownerMemberId: "member_maya",
      title: "Summarize pilot rollout risks for Acme Health",
      status: "todo",
      scheduledFor: at(22, 9),
      source: makeObjectRef(workspaceId, "docs", "document", "doc_customer_rollout", "Acme Health rollout notes"),
      ...stamp("member_zoe", at(17, 9))
    }
  ];

  const channels: Channel[] = [
    {
      id: "channel_announcements",
      workspaceId,
      name: "announcements",
      kind: "public",
      topic: "Major product updates and platform milestones",
      memberIds: members.map((member) => member.id),
      pinned: true,
      unreadCount: 0,
      ...stamp("member_maya", at(1, 12))
    },
    {
      id: "channel_launchpad",
      workspaceId,
      name: "launchpad",
      kind: "private",
      topic: "Core product execution channel",
      memberIds: ["member_maya", "member_jordan", "member_arun"],
      pinned: true,
      unreadCount: 4,
      linkedObject: makeObjectRef(workspaceId, "tracker", "project", "project_launchpad", "Launchpad"),
      ...stamp("member_jordan", at(2, 9, 30))
    },
    {
      id: "channel_dm_maya_jordan",
      workspaceId,
      name: "maya-jordan",
      kind: "dm",
      memberIds: ["member_maya", "member_jordan"],
      pinned: false,
      unreadCount: 2,
      ...stamp("member_maya", at(3, 8))
    },
    {
      id: "channel_doc_architecture",
      workspaceId,
      name: "doc-architecture",
      kind: "activity",
      topic: "Document conversation for Workspace OS architecture",
      memberIds: ["member_maya", "member_jordan", "member_arun"],
      pinned: false,
      unreadCount: 1,
      linkedObject: makeObjectRef(workspaceId, "docs", "document", "doc_architecture", "Workspace OS architecture"),
      ...stamp("member_maya", at(6, 8, 15))
    }
  ];

  const threads: Thread[] = [
    {
      id: "thread_socket_auth",
      workspaceId,
      channelId: "channel_launchpad",
      rootMessageId: "message_launchpad_1",
      replyCount: 2,
      subscriberMemberIds: ["member_maya", "member_jordan"],
      ...stamp("member_maya", at(18, 10))
    }
  ];

  const messages: Message[] = [
    {
      id: "message_announce_1",
      workspaceId,
      channelId: "channel_announcements",
      body: "Beta rollout starts Monday. Keep issues, docs, and notifications linked so inbox context stays useful.",
      mentions: [],
      readByMemberIds: ["member_maya", "member_jordan", "member_arun"],
      reactions: [],
      ...stamp("member_maya", at(18, 8))
    },
    {
      id: "message_launchpad_1",
      workspaceId,
      channelId: "channel_launchpad",
      body: "Socket auth is mostly working. I still want a cleaner membership check before join_room.",
      mentions: ["member_jordan"],
      readByMemberIds: ["member_maya"],
      reactions: [],
      ...stamp("member_maya", at(18, 10))
    },
    {
      id: "message_launchpad_2",
      workspaceId,
      channelId: "channel_launchpad",
      threadId: "thread_socket_auth",
      body: "I can own the audit trail side if the join result stays typed.",
      mentions: [],
      readByMemberIds: ["member_maya", "member_jordan"],
      reactions: [],
      ...stamp("member_jordan", at(18, 10, 12))
    },
    {
      id: "message_dm_1",
      workspaceId,
      channelId: "channel_dm_maya_jordan",
      body: "Can you sanity-check the unread drift bug before the pilot review?",
      mentions: [],
      readByMemberIds: ["member_maya"],
      reactions: [],
      ...stamp("member_jordan", at(19, 16))
    },
    {
      id: "message_doc_1",
      workspaceId,
      channelId: "channel_doc_architecture",
      body: "Added a note on relation loops. We should reject cross-workspace edges at write time.",
      mentions: ["member_maya"],
      readByMemberIds: ["member_arun"],
      reactions: [],
      ...stamp("member_arun", at(19, 11))
    }
  ];

  const notifications: Notification[] = [
    {
      id: "notification_issue_assign",
      workspaceId,
      memberId: "member_arun",
      category: "issues",
      state: "unread",
      title: "Assigned to LP-14",
      snippet: "Collaborative doc cursor presence moved into Todo.",
      object: makeObjectRef(workspaceId, "tracker", "issue", "issue_doc_presence", "Collaborative doc cursor presence"),
      threadId: "thread_socket_auth",
      ...stamp("member_jordan", at(16, 13))
    },
    {
      id: "notification_doc_mention",
      workspaceId,
      memberId: "member_maya",
      category: "documents",
      state: "unread",
      title: "Mentioned in Workspace OS architecture",
      snippet: "Let's reject relation loops at the API boundary, not only in the UI.",
      object: makeObjectRef(workspaceId, "docs", "document", "doc_architecture", "Workspace OS architecture"),
      ...stamp("member_arun", at(16, 11))
    },
    {
      id: "notification_dm",
      workspaceId,
      memberId: "member_maya",
      category: "direct_messages",
      state: "read",
      title: "Jordan sent you a DM",
      snippet: "Can you sanity-check the unread drift bug before the pilot review?",
      object: makeObjectRef(workspaceId, "chat", "channel", "channel_dm_maya_jordan", "maya-jordan"),
      ...stamp("member_jordan", at(19, 16))
    },
    {
      id: "notification_archive",
      workspaceId,
      memberId: "member_maya",
      category: "messages",
      state: "archived",
      title: "Archived launch note",
      snippet: "Beta rollout starts Monday.",
      object: makeObjectRef(workspaceId, "chat", "channel", "channel_announcements", "announcements"),
      ...stamp("member_maya", at(18, 8))
    }
  ];

  const notificationPreferences: NotificationPreference[] = [
    {
      id: "pref_thread_socket_auth",
      workspaceId,
      memberId: "member_maya",
      threadId: "thread_socket_auth",
      subscribed: true,
      ...stamp("member_maya", at(18, 10))
    }
  ];

  const relations: ObjectRelation[] = [
    {
      id: "relation_issue_doc_socket",
      workspaceId,
      from: makeObjectRef(workspaceId, "tracker", "issue", "issue_socket_auth", "Per-workspace socket auth handshake"),
      to: makeObjectRef(workspaceId, "docs", "document", "doc_realtime", "Realtime collaboration checklist"),
      type: "source_for",
      ...stamp("member_maya", at(16, 9))
    },
    {
      id: "relation_issue_contact",
      workspaceId,
      from: makeObjectRef(workspaceId, "tracker", "issue", "issue_contact_linking", "Connect customer contacts to issues"),
      to: makeObjectRef(workspaceId, "contacts", "contact", "contact_zoe", "Zoe Carter"),
      type: "customer_for",
      ...stamp("member_zoe", at(16, 14))
    }
  ];

  const activities: Activity[] = [
    {
      id: "activity_assignment_1",
      workspaceId,
      actorMemberId: "member_jordan",
      object: makeObjectRef(workspaceId, "tracker", "issue", "issue_doc_presence", "Collaborative doc cursor presence"),
      type: "assignment",
      summary: "Assigned Arun to LP-14 and created a linked action item.",
      ...stamp("member_jordan", at(16, 13))
    },
    {
      id: "activity_comment_1",
      workspaceId,
      actorMemberId: "member_arun",
      object: makeObjectRef(workspaceId, "docs", "document", "doc_architecture", "Workspace OS architecture"),
      type: "comment",
      summary: "Commented on object relation loop validation.",
      ...stamp("member_arun", at(16, 11))
    },
    {
      id: "activity_link_1",
      workspaceId,
      actorMemberId: "member_zoe",
      object: makeObjectRef(workspaceId, "tracker", "issue", "issue_contact_linking", "Connect customer contacts to issues"),
      type: "link",
      summary: "Linked CRM-2 to Acme Health contact context.",
      ...stamp("member_zoe", at(16, 14))
    }
  ];

  const attachments: Attachment[] = [
    {
      id: "attachment_system_map",
      workspaceId,
      object: makeObjectRef(workspaceId, "docs", "document", "doc_architecture", "Workspace OS architecture"),
      fileName: "system-map.png",
      mimeType: "image/png",
      sizeBytes: 281550,
      ...stamp("member_maya", at(12, 10))
    }
  ];

  return {
    currentUserId: "user_maya",
    currentSession: {
      id: "session_maya",
      userId: "user_maya",
      token: "demo-session-token",
      expiresAt: at(31, 0),
      ...stamp("user_maya", at(20, 8))
    },
    users,
    workspaces: [workspace],
    members,
    invites: [
      {
        id: "invite_cora",
        workspaceId,
        email: "cora@northstar.app",
        token: "invite-demo-token",
        invitedBy: "user_maya",
        expiresAt: at(30, 0),
        ...stamp("user_maya", at(18, 10))
      }
    ],
    modules,
    channels,
    messages,
    threads,
    notifications,
    notificationPreferences,
    projects,
    issueTypes,
    statuses,
    labels,
    issues,
    issueComments,
    documents,
    revisions,
    documentComments,
    actionItems,
    companies,
    contacts,
    relations,
    activities,
    attachments,
    auditLogs: [
      {
        id: "audit_invite_policy",
        workspaceId,
        actorMemberId: "member_maya",
        action: "workspace.invite_policy.updated",
        metadata: { from: "approved_domains", to: "invite_only" },
        ...stamp("member_maya", at(14, 9))
      },
      {
        id: "audit_contacts_enabled",
        workspaceId,
        actorMemberId: "member_jordan",
        action: "workspace.module.enabled",
        metadata: { module: "contacts" },
        ...stamp("member_jordan", at(14, 9, 30))
      }
    ]
  };
};
