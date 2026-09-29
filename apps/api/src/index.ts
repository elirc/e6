import { config } from "./config";
import { buildApp } from "./app";

const start = async () => {
  const app = await buildApp();
  try {
    await app.listen({
      host: "0.0.0.0",
      port: config.port
    });
  } catch (error) {
    app.log.error(error);
    process.exit(1);
  }
};

void start();
