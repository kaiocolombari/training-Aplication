import type { SessionUser } from "../domain/types";
import type { RosterCoverage } from "../analytics/analytics";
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

export interface SyncCursor {
  since: string;
  afterId: string;
}

export interface SyncChangePage {
  items: { id: string; resourceId: string | null; method: string; route: string; action: string; changedAt: string }[];
  hasMore: boolean;
  nextCursor: SyncCursor | null;
}

export interface AppLogEntry {
  id: number;
  level: "INFO" | "WARN" | "ERROR";
  event: string;
  details: string | null;
  createdAt: string;
}

export interface ApiDownload {
  bytes: number[];
  contentType: string;
}

interface ApiUploadFile {
  fieldName: string;
  fileName: string;
  contentType: string;
  base64: string;
}

function encodeBase64(bytes: Uint8Array) {
  let binary = "";
  const chunkSize = 0x8000;
  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + chunkSize));
  }
  return btoa(binary);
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
  upload: async (method: "POST" | "PUT" | "PATCH" | "DELETE", path: string, form: FormData) => {
    const fields: { name: string; value: string }[] = [];
    const files: ApiUploadFile[] = [];
    let totalFileBytes = 0;
    for (const [name, value] of form.entries()) {
      if (value instanceof File) {
        totalFileBytes += value.size;
        if (value.size > 50 * 1024 * 1024 || totalFileBytes > 80 * 1024 * 1024) {
          throw new Error("Os anexos excedem o limite de envio do Studio (50 MB por arquivo e 80 MB por envio).");
        }
        files.push({
          fieldName: name,
          fileName: value.name,
          contentType: value.type || "application/octet-stream",
          base64: encodeBase64(new Uint8Array(await value.arrayBuffer())),
        });
      } else fields.push({ name, value });
    }
    return invoke<unknown>("api_upload", { method, path, fields, files });
  },
  download: (path: string) => invoke<ApiDownload>("api_download", { path }),
  cached: <T,>(path: string) => invoke<ApiResource<T> | null>("get_cached_resource", { path }),
  localStatus: () => invoke<LocalStatus>("local_status"),
  getSyncCursor: () => invoke<string | null>("get_sync_cursor"),
  setSyncCursor: (cursor: SyncCursor) => invoke<void>("set_sync_cursor", { cursor: JSON.stringify(cursor) }),
  appLogs: (limit = 100) => invoke<AppLogEntry[]>("list_app_logs", { limit }),
  queueOperation: (aggregateType: string, aggregateId: string, operation: string, payload: unknown, state: "pending" | "unknown") =>
    invoke<string>("queue_local_operation", { aggregateType, aggregateId, operation, payload, state }),
  localOperations: () => invoke<LocalOperation[]>("list_local_operations"),
  discardOperation: (operationId: string) => invoke<void>("discard_local_operation", { operationId }),
  analyzeRoster: (students: unknown[]) => invoke<RosterCoverage>("analyze_roster", { students }),
};
