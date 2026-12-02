import { readJson, rateLimit, errorResponse } from "../../../lib/http";
import { scanRepository } from "../../../lib/repository";
export const runtime = "nodejs";
export const maxDuration = 65;
export async function POST(request: Request) {
  try {
    rateLimit(request);
    const body = await readJson(request);
    return Response.json(
      await scanRepository(body.url, process.env.GITHUB_TOKEN?.trim()),
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return errorResponse(error);
  }
}
