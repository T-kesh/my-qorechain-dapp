import { lstat, readFile, readdir } from "node:fs/promises";
import { basename, resolve, relative } from "node:path";
import {
  getLanguageForPath,
  scan,
  shouldIgnorePath,
} from "../scanner/src/engine.js";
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
let totalBytes = 0;

async function addFile(full: string, path: string) {
  if (!getLanguageForPath(path) || shouldIgnorePath(path)) return;
  const info = await lstat(full);
  if (!info.isFile()) return;
  if (files.length >= LIMITS.files)
    throw new Error("More than 200 source files. Select a smaller directory.");
  if (info.size > LIMITS.fileBytes) throw new Error(`${path} exceeds 200 KB.`);
  totalBytes += info.size;
  if (totalBytes > LIMITS.totalBytes)
    throw new Error(
      "Combined source exceeds 2 MB. Select a smaller set of files.",
    );
  files.push({ path, content: await readFile(full, "utf8") });
}

async function walk(dir: string): Promise<void> {
  for (const entry of (await readdir(dir, { withFileTypes: true })).sort(
    (a, b) => a.name.localeCompare(b.name),
  )) {
    const full = resolve(dir, entry.name);
    const path = relative(target, full).replace(/\\/g, "/");
    if (entry.isDirectory() && !shouldIgnorePath(`${path}/`)) await walk(full);
    if (entry.isFile()) await addFile(full, path);
  }
}
try {
  const info = await lstat(target);
  if (info.isDirectory()) await walk(target);
  else if (info.isFile()) await addFile(target, basename(target));
  validateFiles(files);
  const result = scan(files);
  const bundle = await createReport(
    files,
    relative(process.cwd(), target) || ".",
    { mode: "cli" },
    result,
  );
  console.log(
    sarif
      ? JSON.stringify(toSarif(bundle.report), null, 2)
      : JSON.stringify(bundle),
  );
  if (fail && (result.counts.high || result.counts.critical))
    process.exitCode = 2;
} catch (err) {
  console.error(err instanceof Error ? err.message : "Scan failed");
  process.exitCode = 1;
}
