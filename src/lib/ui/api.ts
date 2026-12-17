/** Small fetch wrapper for the browser: always resolves, never throws. */
export async function api<T = unknown>(
  path: string,
  init?: RequestInit,
): Promise<{ ok: boolean; status: number; body: T | null; message: string }> {
  try {
    const res = await fetch(path, {
      ...init,
      headers: init?.body && typeof init.body === "string" ? { "content-type": "application/json", ...init.headers } : init?.headers,
    });
    const body = (await res.json().catch(() => null)) as T | null;
    const message =
      (body as { error?: { message?: string } } | null)?.error?.message ??
      (res.ok ? "" : "Something went wrong. Please try again.");
    return { ok: res.ok, status: res.status, body, message };
  } catch {
    return { ok: false, status: 0, body: null, message: "Couldn't reach Tallymind. Check your connection." };
  }
}
