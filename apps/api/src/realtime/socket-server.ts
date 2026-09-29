import type { FastifyInstance } from "fastify";
import { Server, type Socket } from "socket.io";
import { store, type MemoryStore } from "../data/store";
import { PresenceRegistry } from "./presence-registry";
const respond = (callback: unknown, payload: unknown) => {
  if (typeof callback === "function") (callback as (value: unknown) => void)(payload);
};

export const attachSocketServer = (app: FastifyInstance) => {
  const presence = new PresenceRegistry();
  const io = new Server(app.server, {
    cors: {
      origin: true
    }
  });

  io.on("connection", (socket) => registerSocketHandlers(io, socket, store, presence));
  app.addHook("onClose", async () => {
    await new Promise<void>((resolve) => io.close(() => resolve()));
  });
  return io;
};

export function registerSocketHandlers(io: Pick<Server, "to">, socket: Socket, store: MemoryStore, presence: PresenceRegistry) {
    socket.on("workspace:join", async (payload, callback) => {
      try {
        const workspaceId = payload?.workspaceId;
        if (typeof workspaceId !== "string" || !workspaceId) throw new Error("workspaceId is required");
        store.getWorkspaceBootstrap(workspaceId);
        await socket.join(`workspace:${workspaceId}`);
        respond(callback, { ok: true });
      } catch (error) {
        respond(callback, { ok: false, message: (error as Error).message });
      }
    });

    socket.on("chat:send", (payload, callback) => {
      try {
        const { workspaceId, channelId, body, threadId, clientMessageId } = payload ?? {};
        if (typeof workspaceId !== "string" || typeof channelId !== "string" || typeof body !== "string" || !body.trim()) throw new Error("workspaceId, channelId, and body are required");
        const message = store.createMessage(workspaceId, channelId, { body, threadId, clientMessageId });
        io.to(`workspace:${workspaceId}`).emit("chat:message", message);
        respond(callback, { ok: true, message });
      } catch (error) {
        respond(callback, { ok: false, message: (error as Error).message });
      }
    });

    socket.on("doc:presence", (payload) => {
      try {
        const { workspaceId, documentId, cursor } = payload ?? {};
        if (typeof workspaceId !== "string" || typeof documentId !== "string") throw new Error("workspaceId and documentId are required");
        const memberId = store.getCurrentMemberId(workspaceId);
        if (!store.listDocuments(workspaceId).some((document) => document.id === documentId)) throw new Error("Document not found");
        if (cursor !== undefined && (!cursor || typeof cursor.x !== "number" || typeof cursor.y !== "number" || !Number.isFinite(cursor.x) || !Number.isFinite(cursor.y))) throw new Error("Invalid cursor");
        io.to(`workspace:${workspaceId}`).emit("doc:presence", presence.upsert(socket.id, { workspaceId, documentId, memberId, cursor }));
      } catch {
        socket.emit("doc:error", { error: "Unable to update presence" });
      }
    });

    socket.on("disconnect", () => {
      for (const { key, entries } of presence.removeSocket(socket.id)) {
        io.to(`workspace:${key.split(":")[0]}`).emit("doc:presence", entries);
      }
    });
}
