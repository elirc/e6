export const config = {
  port: Number(process.env.API_PORT ?? 4001),
  origin: process.env.WEB_ORIGIN ?? "http://localhost:3000"
};
