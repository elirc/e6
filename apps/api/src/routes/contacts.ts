import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { store } from "../data/store";

export const contactsRoutes: FastifyPluginAsync = async (app) => {
  app.get("/api/workspaces/:workspaceId/contacts", async (request) => {
    const { workspaceId } = request.params as { workspaceId: string };
    return store.listContacts(workspaceId);
  });

  app.post("/api/workspaces/:workspaceId/contacts/companies", async (request) => {
    const { workspaceId } = request.params as { workspaceId: string };
    const body = z.object({
      name: z.string().min(2),
      website: z.string().optional(),
      domain: z.string().optional(),
      notes: z.string().optional()
    }).parse(request.body);
    return store.createCompany(workspaceId, body);
  });

  app.post("/api/workspaces/:workspaceId/contacts/people", async (request) => {
    const { workspaceId } = request.params as { workspaceId: string };
    const body = z.object({
      name: z.string().min(2),
      kind: z.enum(["internal", "external"]),
      email: z.string().optional(),
      roleTitle: z.string().optional(),
      notes: z.string().optional(),
      companyId: z.string().optional()
    }).parse(request.body);
    return store.createContact(workspaceId, body);
  });
};
