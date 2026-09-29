import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { store } from "../data/store";

const createWorkspaceSchema = z.object({
  name: z.string().min(2),
  slug: z.string().min(2)
});

const updateWorkspaceSchema = z.object({
  name: z.string().min(2).optional(),
  invitePolicy: z.enum(["invite_only", "approved_domains", "open_link"]).optional(),
  enabledModules: z.array(z.enum(["chat", "tracker", "docs", "inbox", "contacts", "planner"])).optional()
});

export const workspaceRoutes: FastifyPluginAsync = async (app) => {
  app.get("/api/workspaces", async () => store.listWorkspaces());

  app.post("/api/workspaces", async (request) => {
    const body = createWorkspaceSchema.parse(request.body);
    return store.createWorkspace(body);
  });

  app.get("/api/workspaces/:workspaceId/bootstrap", async (request) => {
    const { workspaceId } = request.params as { workspaceId: string };
    return store.getWorkspaceBootstrap(workspaceId);
  });

  app.patch("/api/workspaces/:workspaceId/settings", async (request) => {
    const { workspaceId } = request.params as { workspaceId: string };
    const body = updateWorkspaceSchema.parse(request.body);
    return store.updateWorkspaceSettings(workspaceId, body);
  });

  app.post("/api/workspaces/:workspaceId/invites", async (request) => {
    const body = z.object({ email: z.string().email() }).parse(request.body);
    return {
      success: true,
      workspaceId: (request.params as { workspaceId: string }).workspaceId,
      email: body.email
    };
  });

  app.post("/api/workspaces/:workspaceId/invites/accept", async (request) => {
    const body = z.object({ token: z.string().min(4) }).parse(request.body);
    return {
      success: true,
      token: body.token
    };
  });
};
