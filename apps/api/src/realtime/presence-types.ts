export type PresenceEntry = {
  workspaceId: string;
  documentId: string;
  memberId: string;
  cursor?: { x: number; y: number };
};
