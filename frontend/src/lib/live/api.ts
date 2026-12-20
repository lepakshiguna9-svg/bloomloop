"use client";
import type { components } from "@/lib/api-types";
import { API_URL } from "./config";
import { getIdToken } from "./auth";

export type S = components["schemas"];

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly requestId?: string,
  ) {
    super(message);
  }
}

type Query = Record<string, string | number | boolean | undefined>;

async function request<T>(method: string, path: string, body?: unknown, query?: Query): Promise<T> {
  const token = await getIdToken();
  const qs = query
    ? "?" + new URLSearchParams(Object.entries(query).filter(([, v]) => v !== undefined).map(([k, v]) => [k, String(v)])).toString()
    : "";
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}${qs}`, {
      method,
      headers: {
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, "network_error", "Cannot reach the BloomLoop server. Check your connection and try again.");
  }
  if (res.status === 204) return undefined as T;
  const text = await res.text();
  const data = text ? (JSON.parse(text) as unknown) : undefined;
  if (!res.ok) {
    const err = (data as { error?: { code?: string; message?: string; details?: unknown }; request_id?: string; message?: string } | undefined) ?? {};
    const detailText = Array.isArray(err.error?.details)
      ? " " + (err.error!.details as { loc?: unknown[]; msg?: string }[]).map((d) => `${(d.loc ?? []).slice(1).join(".")}: ${d.msg}`).join("; ")
      : "";
    throw new ApiError(res.status, err.error?.code ?? (res.status === 401 ? "unauthorized" : "error"), (err.error?.message ?? err.message ?? `Request failed (${res.status})`) + detailText, err.request_id);
  }
  return data as T;
}

export const api = {
  get: <T>(path: string, query?: Query) => request<T>("GET", path, undefined, query),
  post: <T>(path: string, body?: unknown) => request<T>("POST", path, body ?? {}),
  patch: <T>(path: string, body: unknown) => request<T>("PATCH", path, body),
  put: <T>(path: string, body: unknown) => request<T>("PUT", path, body),
};

/** Plain-language message for any thrown value, for showing next to the action. */
export function errorText(err: unknown): string {
  if (err instanceof ApiError) {
    const map: Record<string, string> = {
      forbidden: "Your role cannot do this.",
      invalid_transition: "This step is not allowed in the current status.",
      concurrent_update: "Someone else changed this. Reload and try again.",
      batch_locked: "This batch is already planned and can no longer be edited.",
      event_locked: "This event already has collections, so the venue cannot change.",
      collector_not_verified: "That collector has not been verified yet.",
      evidence_content_mismatch: "That file is not a real image of the type it claims to be.",
    };
    return map[err.code] ?? err.message;
  }
  return err instanceof Error ? err.message : "Something went wrong.";
}
