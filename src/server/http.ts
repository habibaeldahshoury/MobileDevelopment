export class HttpError extends Error {
  status: number;
  fields: Record<string, string>;

  constructor(status: number, message: string, fields: Record<string, string> = {}) {
    super(message);
    this.name = "HttpError";
    this.status = status;
    this.fields = fields;
  }
}

export function route(handler: (request: Request) => Promise<Response>) {
  return async (request: Request): Promise<Response> => {
    try {
      return await handler(request);
    } catch (error) {
      if (error instanceof HttpError) {
        return Response.json({ error: error.message, fields: error.fields }, { status: error.status });
      }
      console.error(`[api] ${request.method} ${new URL(request.url).pathname} failed`, error);
      return Response.json(
        { error: "The server could not complete the request. Please try again." },
        { status: 500 },
      );
    }
  };
}

export async function readJson(request: Request): Promise<Record<string, unknown>> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    throw new HttpError(400, "The request body must be valid JSON.");
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new HttpError(400, "The request body must be a JSON object.");
  }
  return body as Record<string, unknown>;
}

export function userIdFrom(value: unknown) {
  if (typeof value !== "string" || !/^[A-Za-z0-9_-]{3,128}$/.test(value)) {
    throw new HttpError(400, "A valid user id is required.");
  }
  return value;
}

export function assertValid(errors: Record<string, string>) {
  const messages = Object.values(errors);
  if (messages.length > 0) {
    throw new HttpError(422, messages[0], errors);
  }
}
