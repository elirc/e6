import type { FastifyInstance } from "fastify";
import { Server } from "socket.io";
import { store } from "../data/store";

type PresenceEntry = {
  workspaceId: string;
  documentId: string;
  memberId: string;
  cursor?: { x: number; y: number };
};

const presenceByDocument = new Map<string, Map<string, PresenceEntry>>();

export const attachSocketServer = (app: FastifyInstance) => {
  const io = new Server(app.server, {
    cors: {
      origin: true
    }
  });

  io.on("connection", (socket) => {
    socket.on("workspace:join", ({ workspaceId }, callback) => {
      try {
        store.getWorkspaceBootstrap(workspaceId);
        socket.join(`workspace:${workspaceId}`);
        callback?.({ ok: true });
      } catch (error) {
        callback?.({ ok: false, message: (error as Error).message });
      }
    });

    socket.on("chat:send", ({ workspaceId, channelId, body, threadId, clientMessageId }, callback) => {
      try {
        const message = store.createMessage(workspaceId, channelId, { body, threadId, clientMessageId });
        io.to(`workspace:${workspaceId}`).emit("chat:message", message);
        callback?.({ ok: true, message });
      } catch (error) {
        callback?.({ ok: false, message: (error as Error).message });
      }
    });

    socket.on("doc:presence", (entry: PresenceEntry) => {
      const key = `${entry.workspaceId}:${entry.documentId}`;
      const existing = presenceByDocument.get(key) ?? new Map<string, PresenceEntry>();
      existing.set(entry.memberId, entry);
      presenceByDocument.set(key, existing);
      io.to(`workspace:${entry.workspaceId}`).emit("doc:presence", Array.from(existing.values()));
    });

    socket.on("disconnect", () => {
      for (const [key, entries] of presenceByDocument.entries()) {
        if (entries.size === 0) {
          presenceByDocument.delete(key);
        }
      }
    });
  });

  return io;
};
