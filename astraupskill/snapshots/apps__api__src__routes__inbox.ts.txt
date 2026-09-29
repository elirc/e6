import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { store } from "../data/store";

export const inboxRoutes: FastifyPluginAsync = async (app) => {
  app.get("/api/workspaces/:workspaceId/inbox/notifications", async (request) => {
    const { workspaceId } = request.params as { workspaceId: string };
    const query = request.query as { state?: "unread" | "read" | "archived"; category?: "all" | "issues" | "documents" | "direct_messages" | "messages" };
    return {
      notifications: store.listNotifications(workspaceId, query),
      summary: store.getWorkspaceBootstrap(workspaceId).inbox.summary
    };
  });

  app.patch("/api/workspaces/:workspaceId/inbox/notifications/:notificationId", async (request) => {
    const { workspaceId, notificationId } = request.params as { workspaceId: string; notificationId: string };
    const body = z.object({ state: z.enum(["unread", "read", "archived"]) }).parse(request.body);
    return store.updateNotification(workspaceId, notificationId, body.state);
  });

  app.post("/api/workspaces/:workspaceId/inbox/subscriptions/unsubscribe", async (request) => {
    const body = z.object({ threadId: z.string().optional(), objectId: z.string().optional() }).parse(request.body);
    return {
      success: true,
      ...body
    };
  });
};
