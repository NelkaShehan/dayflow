import type { SessionUser } from "@/lib/types";

const FALLBACK_TOKEN_KEY = "dayflow_fallback_session";

export function readFallbackToken(): string | null {
  try {
    return typeof window === "undefined" ? null : sessionStorage.getItem(FALLBACK_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function authHeaders(): Record<string, string> {
  const token = readFallbackToken();
  // Preview proxies may reserve/strip the standard Authorization header.
  return token ? { "X-Dayflow-Session": token } : {};
}

export function clearFallbackSession() {
  try { sessionStorage.removeItem(FALLBACK_TOKEN_KEY); } catch { /* Storage may be unavailable. */ }
}

export class WorkspaceRequestError extends Error {
  constructor(message: string, public status: number) {
    super(message);
    this.name = "WorkspaceRequestError";
  }
}

/** Signed-token transport that works even when preview proxies drop auth headers. */
export async function workspaceRequest<T>(
  action: "snapshot" | "create" | "update" | "delete" | "reminderStatus" | "testReminder" | "checkReminders",
  payload: { id?: string; input?: unknown } = {},
): Promise<T> {
  const token = readFallbackToken();
  if (!token) throw new WorkspaceRequestError("Your session has expired.", 401);

  const response = await fetch("/api/workspace", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token, action, ...payload }),
    credentials: "omit",
    cache: "no-store",
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new WorkspaceRequestError(data.error || "Workspace request failed", response.status);
  return data as T;
}

/** Keep the safer HTTP-only cookie when available; fall back only for embeds. */
export async function establishClientSession(data: { user: SessionUser; token: string }) {
  // Preview cookies may work for one fetch but disappear on navigation.
  // Keep a per-tab fallback in embedded and preview-hosted sessions.
  let embedded = false;
  try { embedded = window.self !== window.top; } catch { embedded = true; }
  const previewHost = window.location.hostname.endsWith(".e2b.app");
  if (!embedded && !previewHost) {
    try {
      const response = await fetch("/api/auth/me", { credentials: "same-origin", cache: "no-store" });
      if (response.ok) {
        const current = await response.json();
        if (current.user?.id === data.user.id) {
          clearFallbackSession();
          return;
        }
      }
    } catch { /* Continue with fallback auth if the cookie check failed. */ }
  }

  if (!data.token || typeof data.token !== "string") {
    throw new Error("Could not establish a session. Please try again.");
  }
  try {
    sessionStorage.setItem(FALLBACK_TOKEN_KEY, data.token);
  } catch {
    throw new Error("This browser is blocking session storage. Open the preview in a new tab.");
  }
}
