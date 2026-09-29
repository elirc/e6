import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { store } from "../data/store";

const authBodySchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  name: z.string().min(2).optional()
});

export const authRoutes: FastifyPluginAsync = async (app) => {
  app.get("/api/auth/me", async () => ({
    user: store.getCurrentUser(),
    session: store.getCurrentSession()
  }));

  app.post("/api/auth/register", async (request) => {
    const body = authBodySchema.extend({ name: z.string().min(2) }).parse(request.body);
    return {
      user: {
        ...store.getCurrentUser(),
        name: body.name,
        email: body.email
      },
      session: store.getCurrentSession()
    };
  });

  app.post("/api/auth/login", async (request) => {
    const body = authBodySchema.parse(request.body);
    return {
      email: body.email,
      user: store.getCurrentUser(),
      session: store.getCurrentSession()
    };
  });

  app.post("/api/auth/logout", async () => ({
    success: true
  }));

  app.post("/api/auth/password-reset", async (request) => {
    const body = z.object({ email: z.string().email() }).parse(request.body);
    return {
      success: true,
      email: body.email
    };
  });
};
