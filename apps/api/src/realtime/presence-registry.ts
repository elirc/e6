import type { PresenceEntry } from "./presence-types";

export class PresenceRegistry {
  private entries = new Map<string, Map<string, PresenceEntry>>();
  private keysBySocket = new Map<string, Set<string>>();

  upsert(socketId: string, entry: PresenceEntry) {
    const key = `${entry.workspaceId}:${entry.documentId}`;
    const values = this.entries.get(key) ?? new Map<string, PresenceEntry>();
    values.set(socketId, entry);
    this.entries.set(key, values);
    const keys = this.keysBySocket.get(socketId) ?? new Set<string>();
    keys.add(key);
    this.keysBySocket.set(socketId, keys);
    return [...values.values()];
  }

  removeSocket(socketId: string) {
    const changes: Array<{ key: string; entries: PresenceEntry[] }> = [];
    for (const key of this.keysBySocket.get(socketId) ?? []) {
      const values = this.entries.get(key);
      values?.delete(socketId);
      const next = values ? [...values.values()] : [];
      if (!values || values.size === 0) this.entries.delete(key);
      changes.push({ key, entries: next });
    }
    this.keysBySocket.delete(socketId);
    return changes;
  }
}
