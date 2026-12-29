"use client";
import { useCallback, useEffect, useState } from "react";

/** A refusal from the API. `message` is plain English and safe to show. */
export class ApiError extends Error {
  constructor(readonly status: number, readonly code: string, message: string, readonly fields: { field: string; message: string }[] = []) { super(message); }
}
export const problemText = (e: unknown) => (e instanceof ApiError ? e.message : "Something went wrong on our side. Please try again.");

type Method = "GET" | "POST" | "PUT" | "DELETE";
const csrf = () => document.cookie.split("; ").find((c) => c.startsWith("__Host-csrf="))?.slice("__Host-csrf=".length);

async function refusal(answer: Response) {
  const body = await answer.json().catch(() => null) as { code?: string; detail?: string; fields?: { field: string; message: string }[] } | null;
  return new ApiError(answer.status, body?.code ?? "UNEXPECTED", (body?.code && body.detail) || "Something went wrong on our side. Please try again.", body?.fields);
}

/** One request to our own server. The session cookie travels by itself and scripts cannot read it. */
export async function call<T = void>(method: Method, path: string, body?: unknown, { key, last }: { key?: string; /** Finishes even when the page is closing. */ last?: boolean } = {}): Promise<T> {
  const send = async () => {
    if (method !== "GET" && !csrf()) await fetch("/api/session", { cache: "no-store" });
    const form = body instanceof FormData;
    return fetch(`/api${path}`, {
      method, cache: "no-store", keepalive: last, body: form ? body : body === undefined ? undefined : JSON.stringify(body),
      headers: { Accept: "application/json, application/problem+json", ...(body !== undefined && !form ? { "Content-Type": "application/json" } : {}), ...(method !== "GET" ? { "X-CSRF-Token": csrf() ?? "" } : {}), ...(key ? { "Idempotency-Key": key } : {}) },
    });
  };
  let answer: Response;
  try { answer = await send(); } catch { throw new ApiError(0, "OFFLINE", "We could not reach our server. Check your connection and try again."); }
  if (!answer.ok) {
    let problem = await refusal(answer);
    if (problem.code === "CSRF_TOKEN_MISSING") { await fetch("/api/session", { cache: "no-store" }).catch(() => null); answer = await send(); if (!answer.ok) problem = await refusal(answer); }
    if (!answer.ok) throw problem;
  }
  const text = await answer.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

/** Loads something for a page, again on request, and every `every` milliseconds while the page is in view. `load` must stay the same function. */
export function useLoad<T>(load: () => Promise<T>, every?: number) {
  const [state, setState] = useState<{ data?: T; error?: ApiError }>({});
  const reload = useCallback(() => load().then((data) => setState({ data }), (e) => setState((s) => ({ data: e instanceof ApiError && [401, 403, 404].includes(e.status) ? undefined : s.data, error: e instanceof ApiError ? e : new ApiError(0, "UNEXPECTED", problemText(e)) }))), [load]);
  useEffect(() => {
    void reload(); if (!every) return;
    const timer = setInterval(() => { if (document.visibilityState === "visible") void reload(); }, every);
    return () => clearInterval(timer);
  }, [reload, every]);
  return { ...state, reload };
}
