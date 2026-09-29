import type { HealthStatus, WorkspaceBootstrap, WorkspaceCollectionResponse } from "@workspace/domain";

const apiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:4001/api";

async function apiGet<T>(path: string): Promise<T> {
  const response = await fetch(`${apiBaseUrl}${path}`, {
    cache: "no-store"
  });

  if (!response.ok) {
    throw new Error(`API request failed for ${path}`);
  }

  return response.json() as Promise<T>;
}

export const getMe = () => apiGet<{ user: { name: string; email: string } }>("/auth/me");

export const getWorkspaces = () => apiGet<WorkspaceCollectionResponse>("/workspaces");

export const getWorkspaceBootstrap = (workspaceId: string) =>
  apiGet<WorkspaceBootstrap>(`/workspaces/${workspaceId}/bootstrap`);

export const getPlatformStatus = () =>
  apiGet<{ status: HealthStatus; websocketRooms: string; backgroundJobs: string[] }>("/platform/status");
