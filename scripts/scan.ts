import { readFile, readdir } from "node:fs/promises";
import { resolve, relative, extname } from "node:path";
import { scan, shouldIgnorePath } from "../scanner/src/engine.js";
import {
  createReport,
  toSarif,
  validateFiles,
  LIMITS,
  type SourceFile,
} from "../scanner/src/report.js";

const args = process.argv.slice(2);
const sarif = args.includes("--sarif");
const fail = args.includes("--fail-on-high");
const target = resolve(args.find((a) => !a.startsWith("--")) || ".");
const files: SourceFile[] = [];
async function walk(dir: string): Promise<void> {
  for (const entry of (await readdir(dir, { withFileTypes: true })).sort(
    (a, b) => a.name.localeCompare(b.name),
  )) {
    const full = resolve(dir, entry.name);
    const path = relative(target, full).replace(/\\/g, "/");
    if (
      entry.isSymbolicLink() ||
      shouldIgnorePath(`${path}${entry.isDirectory() ? "/" : ""}`)
    )
      continue;
    if (entry.isDirectory()) await walk(full);
    else if (
      [".sol", ".rs", ".ts", ".tsx", ".js", ".jsx", ".mjs"].includes(
        extname(path),
      )
    ) {
      if (files.length >= LIMITS.files)
        throw new Error(
          "More than 200 source files. Select a smaller directory.",
        );
      files.push({ path, content: await readFile(full, "utf8") });
      validateFiles(files);
    }
  }
}
try {
  await walk(target);
  const result = scan(files);
  const bundle = await createReport(
    files,
    relative(process.cwd(), target) || ".",
    { mode: "cli" },
    result,
  );
  console.log(JSON.stringify(sarif ? toSarif(bundle.report) : bundle, null, 2));
  if (fail && (result.counts.high || result.counts.critical))
    process.exitCode = 2;
} catch (err) {
  console.error(err instanceof Error ? err.message : "Scan failed");
  process.exitCode = 1;
}
