import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { store } from "../data/store";

export const chatRoutes: FastifyPluginAsync = async (app) => {
  app.get("/api/workspaces/:workspaceId/chat/channels", async (request) => {
    const { workspaceId } = request.params as { workspaceId: string };
    return { channels: store.listChannels(workspaceId) };
  });

  app.post("/api/workspaces/:workspaceId/chat/channels", async (request) => {
    const { workspaceId } = request.params as { workspaceId: string };
    const body = z.object({
      name: z.string().min(2),
      kind: z.enum(["public", "private", "dm", "group_dm", "activity"]),
      topic: z.string().optional()
    }).parse(request.body);
    return store.createChannel(workspaceId, body);
  });

  app.get("/api/workspaces/:workspaceId/chat/channels/:channelId/messages", async (request) => {
    const { workspaceId, channelId } = request.params as { workspaceId: string; channelId: string };
    return { messages: store.listMessages(workspaceId, channelId) };
  });

  app.post("/api/workspaces/:workspaceId/chat/channels/:channelId/messages", async (request) => {
    const { workspaceId, channelId } = request.params as { workspaceId: string; channelId: string };
    const body = z.object({
      body: z.string().min(1),
      mentions: z.array(z.string()).optional(),
      threadId: z.string().optional(),
      clientMessageId: z.string().optional()
    }).parse(request.body);
    return store.createMessage(workspaceId, channelId, body);
  });

  app.post("/api/workspaces/:workspaceId/chat/messages/:messageId/reactions", async (request) => {
    const { workspaceId, messageId } = request.params as { workspaceId: string; messageId: string };
    const body = z.object({ emoji: z.string().min(1) }).parse(request.body);
    return store.addReaction(workspaceId, messageId, body.emoji);
  });
};
