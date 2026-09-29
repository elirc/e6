import type { FastifyPluginAsync } from "fastify";
import { store } from "../data/store";

export const platformRoutes: FastifyPluginAsync = async (app) => {
  app.get("/health", async () => store.getHealth());

  app.get("/api/platform/modules", async () => ({
    modules: store.getModules()
  }));

  app.get("/api/workspaces/:workspaceId/platform/activity", async (request) => {
    const { workspaceId } = request.params as { workspaceId: string };
    return { activities: store.listActivities(workspaceId) };
  });

  app.get("/api/workspaces/:workspaceId/platform/relations", async (request) => {
    const { workspaceId } = request.params as { workspaceId: string };
    return { relations: store.listRelations(workspaceId) };
  });

  app.get("/api/platform/status", async () => ({
    status: store.getHealth(),
    websocketRooms: "workspace-scoped",
    backgroundJobs: ["notifications", "search-indexing", "email-invites"]
  }));
};
