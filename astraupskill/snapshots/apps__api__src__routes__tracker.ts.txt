import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { store } from "../data/store";

export const trackerRoutes: FastifyPluginAsync = async (app) => {
  app.get("/api/workspaces/:workspaceId/tracker/projects", async (request) => {
    const { workspaceId } = request.params as { workspaceId: string };
    return { projects: store.listProjects(workspaceId) };
  });

  app.post("/api/workspaces/:workspaceId/tracker/projects", async (request) => {
    const { workspaceId } = request.params as { workspaceId: string };
    const body = z.object({
      name: z.string().min(2),
      key: z.string().min(2),
      description: z.string().min(2),
      autoJoinNewMembers: z.boolean().default(false)
    }).parse(request.body);
    return store.createProject(workspaceId, body);
  });

  app.get("/api/workspaces/:workspaceId/tracker/issues", async (request) => {
    const { workspaceId } = request.params as { workspaceId: string };
    return store.getTrackerSnapshot(workspaceId);
  });

  app.post("/api/workspaces/:workspaceId/tracker/issues", async (request) => {
    const { workspaceId } = request.params as { workspaceId: string };
    const body = z.object({
      projectId: z.string(),
      issueTypeId: z.string(),
      statusId: z.string(),
      title: z.string().min(2),
      summary: z.string().min(2),
      priority: z.enum(["low", "medium", "high", "urgent"]),
      labelIds: z.array(z.string()).default([]),
      assigneeMemberId: z.string().optional(),
      dueDate: z.string().optional(),
      estimatePoints: z.number().optional()
    }).parse(request.body);
    return store.createIssue(workspaceId, body);
  });

  app.patch("/api/workspaces/:workspaceId/tracker/issues/:issueId", async (request) => {
    const { workspaceId, issueId } = request.params as { workspaceId: string; issueId: string };
    const body = z.object({
      statusId: z.string().optional(),
      assigneeMemberId: z.string().optional(),
      title: z.string().min(2).optional(),
      summary: z.string().min(2).optional()
    }).parse(request.body);
    return store.updateIssue(workspaceId, issueId, body);
  });
};
