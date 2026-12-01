import { NextResponse } from "next/server";
import { scan } from "scanner";

const MAX_FILES = 200;
const MAX_FILE_SIZE_BYTES = 200 * 1024; // 200 KB

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { files } = body;

    if (!files || !Array.isArray(files) || files.length === 0) {
      return NextResponse.json(
        { error: "Invalid payload: 'files' array is required and must not be empty." },
        { status: 400 }
      );
    }

    if (files.length > MAX_FILES) {
      return NextResponse.json(
        { error: `Too many files: maximum ${MAX_FILES} files per scan.` },
        { status: 400 }
      );
    }

    for (const f of files) {
      if (!f || typeof f.path !== "string" || typeof f.content !== "string") {
        return NextResponse.json(
          { error: "Each file must have a string 'path' and string 'content'." },
          { status: 400 }
        );
      }
      if (Buffer.byteLength(f.content, "utf8") > MAX_FILE_SIZE_BYTES) {
        return NextResponse.json(
          { error: `File '${f.path}' exceeds the 200 KB size limit.` },
          { status: 400 }
        );
      }
    }

    const result = scan(files);
    return NextResponse.json(result);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to execute scan.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
