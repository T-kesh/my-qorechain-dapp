import { scan } from "scanner";
import { validateFiles } from "../../../../scanner/src/report";
import {
  readJson,
  rateLimit,
  errorResponse,
  HttpError,
} from "../../../lib/http";
export const runtime = "nodejs";
export async function POST(request: Request) {
  try {
    rateLimit(request);
    const body = await readJson(request, 12582912);
    try {
      validateFiles(body.files);
    } catch (error) {
      throw new HttpError(
        error instanceof Error ? error.message : "Invalid source files.",
      );
    }
    const result = scan(body.files);
    if (!result.coverage?.scanned)
      throw new HttpError(
        "No supported, non-empty source files were scanned.",
        422,
      );
    return Response.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return errorResponse(error);
  }
}
