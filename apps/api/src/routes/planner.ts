import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { store } from "../data/store";

export const plannerRoutes: FastifyPluginAsync = async (app) => {
  app.get("/api/workspaces/:workspaceId/planner/action-items", async (request) => {
    const { workspaceId } = request.params as { workspaceId: string };
    return store.listActionItems(workspaceId);
  });

  app.post("/api/workspaces/:workspaceId/planner/action-items", async (request) => {
    const { workspaceId } = request.params as { workspaceId: string };
    const body = z.object({
      title: z.string().min(2),
      status: z.enum(["todo", "scheduled", "in_progress", "done"]),
      scheduledFor: z.string().optional(),
      reminderAt: z.string().optional(),
      source: z.any().optional()
    }).parse(request.body);
    return store.createActionItem(workspaceId, body);
  });

  app.patch("/api/workspaces/:workspaceId/planner/action-items/:actionItemId", async (request) => {
    const { workspaceId, actionItemId } = request.params as { workspaceId: string; actionItemId: string };
    const body = z.object({
      status: z.enum(["todo", "scheduled", "in_progress", "done"]).optional(),
      scheduledFor: z.string().optional(),
      reminderAt: z.string().optional()
    }).parse(request.body);
    return store.updateActionItem(workspaceId, actionItemId, body);
  });
};
