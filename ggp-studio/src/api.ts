import type { SessionUser } from "./types";
import type { RosterCoverage } from "./analytics";
import { invoke } from "@tauri-apps/api/core";

export interface Bootstrap {
  apiBaseUrl: string;
  databasePath: string;
  termsVersion: string;
}

export interface ApiResource<T = unknown> {
  data: T;
  source: "server" | "local-cache";
  fetchedAt: string | null;
}

export interface LocalStatus {
  databasePath: string;
  cachedResources: number;
  pendingOperations: number;
  lastSyncAt: string | null;
}

export interface LocalOperation {
  id: string;
  aggregateType: string;
  aggregateId: string;
  operation: string;
  state: "pending" | "unknown" | "conflict" | string;
  createdAt: string;
}

export const desktopApi = {
  bootstrap: () => invoke<Bootstrap>("bootstrap"),
  setBaseUrl: (url: string) => invoke<string>("set_api_base_url", { url }),
  login: (email: string, password: string) =>
    invoke<SessionUser>("login", { email, password }),
  currentSession: () => invoke<SessionUser>("current_session"),
  cachedSession: () => invoke<SessionUser | null>("cached_session"),
  logout: () => invoke<void>("logout"),
  get: <T,>(path: string) => invoke<ApiResource<T>>("api_get", { path }),
  mutate: <T = unknown>(method: "POST" | "PUT" | "PATCH" | "DELETE", path: string, body?: unknown) =>
    invoke<T>("api_mutate", { method, path, body: body ?? null }),
  cached: <T,>(path: string) => invoke<ApiResource<T> | null>("get_cached_resource", { path }),
  localStatus: () => invoke<LocalStatus>("local_status"),
  queueOperation: (aggregateType: string, aggregateId: string, operation: string, payload: unknown, state: "pending" | "unknown") =>
    invoke<string>("queue_local_operation", { aggregateType, aggregateId, operation, payload, state }),
  localOperations: () => invoke<LocalOperation[]>("list_local_operations"),
  discardOperation: (operationId: string) => invoke<void>("discard_local_operation", { operationId }),
  analyzeRoster: (students: unknown[]) => invoke<RosterCoverage>("analyze_roster", { students }),
};
