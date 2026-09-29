const intervalMs = Number(process.env.WORKER_POLL_INTERVAL_MS ?? 5000);
const statusUrl = `${process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:4001/api"}/platform/status`;

async function tick() {
  try {
    const response = await fetch(statusUrl, { cache: "no-store" });
    const payload = (await response.json()) as { backgroundJobs: string[] };
    console.log(`[worker] heartbeat ${new Date().toISOString()} :: ${payload.backgroundJobs.join(", ")}`);
  } catch (error) {
    console.error(`[worker] unable to reach API at ${statusUrl}`, error);
  }
}

void tick();
setInterval(() => void tick(), intervalMs);
