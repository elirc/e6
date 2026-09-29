import cors from "@fastify/cors";
import Fastify from "fastify";
import { config } from "./config";
import { attachSocketServer } from "./realtime/socket-server";
import { authRoutes } from "./routes/auth";
import { chatRoutes } from "./routes/chat";
import { contactsRoutes } from "./routes/contacts";
import { docsRoutes } from "./routes/docs";
import { inboxRoutes } from "./routes/inbox";
import { plannerRoutes } from "./routes/planner";
import { platformRoutes } from "./routes/platform";
import { trackerRoutes } from "./routes/tracker";
import { workspaceRoutes } from "./routes/workspaces";

export const buildApp = async () => {
  const app = Fastify({ logger: true });

  await app.register(cors, {
    origin: config.origin,
    credentials: true
  });

  await app.register(platformRoutes);
  await app.register(authRoutes);
  await app.register(workspaceRoutes);
  await app.register(chatRoutes);
  await app.register(inboxRoutes);
  await app.register(trackerRoutes);
  await app.register(docsRoutes);
  await app.register(plannerRoutes);
  await app.register(contactsRoutes);

  attachSocketServer(app);

  return app;
};
