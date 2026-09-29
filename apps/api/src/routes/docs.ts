import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { store } from "../data/store";

export const docsRoutes: FastifyPluginAsync = async (app) => {
  app.get("/api/workspaces/:workspaceId/docs/documents", async (request) => {
    const { workspaceId } = request.params as { workspaceId: string };
    return { documents: store.listDocuments(workspaceId) };
  });

  app.post("/api/workspaces/:workspaceId/docs/documents", async (request) => {
    const { workspaceId } = request.params as { workspaceId: string };
    const body = z.object({
      title: z.string().min(2),
      summary: z.string().min(2),
      folder: z.string().optional()
    }).parse(request.body);
    return store.createDocument(workspaceId, body);
  });

  app.get("/api/workspaces/:workspaceId/docs/documents/:documentId/revisions", async (request) => {
    const { workspaceId, documentId } = request.params as { workspaceId: string; documentId: string };
    return { revisions: store.listDocumentRevisions(workspaceId, documentId) };
  });
};
