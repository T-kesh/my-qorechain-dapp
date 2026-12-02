import { ScanLimitError } from "scanner";

export class HttpError extends Error {
  constructor(
    message: string,
    public status = 400,
  ) {
    super(message);
  }
}
export async function readBounded(
  response: Response | Request,
  maxBytes: number,
): Promise<string> {
  const length = Number(response.headers.get("content-length"));
  if (length > maxBytes)
    throw new HttpError("Payload exceeds the allowed size.", 413);
  if (!response.body) return "";
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const next = await reader.read();
      if (next.done) break;
      size += next.value.byteLength;
      if (size > maxBytes)
        throw new HttpError("Payload exceeds the allowed size.", 413);
      chunks.push(next.value);
    }
  } finally {
    await reader.cancel().catch(() => undefined);
    reader.releaseLock();
  }
  const all = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    all.set(chunk, offset);
    offset += chunk.length;
  }
  return new TextDecoder("utf-8", { fatal: true }).decode(all);
}
// Per-process abuse guard; use a shared limiter at the edge for multi-instance deployments.
const hits = new Map<string, { count: number; until: number }>();
export function rateLimit(request: Request): void {
  const now = Date.now();
  for (const [key, value] of hits) if (value.until < now) hits.delete(key);
  const key =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const entry = hits.get(key) || { count: 0, until: now + 600000 };
  if (entry.count >= 10)
    throw new HttpError(
      "Scan limit reached. Please retry in ten minutes.",
      429,
    );
  if (hits.size > 10000)
    throw new HttpError("Scanner is busy. Try again shortly.", 503);
  entry.count++;
  hits.set(key, entry);
}
export async function readJson(
  request: Request,
  maxBytes = 8192,
): Promise<Record<string, unknown>> {
  let body: unknown;
  try {
    body = JSON.parse(await readBounded(request, maxBytes));
  } catch (error) {
    if (error instanceof HttpError) throw error;
    throw new HttpError("Invalid JSON payload.");
  }
  if (!body || typeof body !== "object" || Array.isArray(body))
    throw new HttpError("Expected a JSON object.");
  return body as Record<string, unknown>;
}
export function errorResponse(error: unknown): Response {
  if (error instanceof ScanLimitError)
    error = new HttpError(error.message, 422);
  const status = error instanceof HttpError ? error.status : 502;
  return Response.json(
    {
      error:
        error instanceof HttpError
          ? error.message
          : "The upstream service could not complete this request. Please retry.",
    },
    {
      status,
      headers: {
        "Cache-Control": "no-store",
        ...(status === 429 ? { "Retry-After": "600" } : {}),
      },
    },
  );
}
