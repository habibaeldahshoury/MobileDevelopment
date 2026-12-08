const BASE_URL = (process.env.EXPO_PUBLIC_API_URL ?? "").replace(/\/+$/, "");
const TIMEOUT_MS = 15000;

export class ApiError extends Error {
  status: number;
  fields: Record<string, string>;

  constructor(status: number, message: string, fields: Record<string, string> = {}) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.fields = fields;
  }
}

export function errorMessage(error: unknown) {
  return error instanceof Error && error.message ? error.message : "Something went wrong. Please try again.";
}

type RequestOptions = {
  method?: "GET" | "POST" | "PUT";
  body?: unknown;
  timeoutMs?: number;
};

export async function request<T>(path: string, { method = "GET", body, timeoutMs = TIMEOUT_MS }: RequestOptions = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  let response: Response;
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      method,
      headers: body === undefined ? { Accept: "application/json" } : { Accept: "application/json", "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: controller.signal,
    });
  } catch {
    clearTimeout(timer);
    throw new ApiError(
      0,
      controller.signal.aborted
        ? "The server took too long to respond. Please try again."
        : "Could not reach the server. Check your internet connection and try again.",
    );
  }

  let payload: unknown = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  } finally {
    clearTimeout(timer);
  }

  const data = (payload ?? {}) as { error?: unknown; fields?: unknown };
  if (!response.ok) {
    throw new ApiError(
      response.status,
      typeof data.error === "string" ? data.error : `The server returned an error (${response.status}).`,
      data.fields && typeof data.fields === "object" ? (data.fields as Record<string, string>) : {},
    );
  }
  if (payload === null) {
    throw new ApiError(response.status, "The server sent an invalid response.");
  }
  return payload as T;
}
