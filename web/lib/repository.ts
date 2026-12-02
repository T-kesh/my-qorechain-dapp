import { scan, shouldIgnorePath, getLanguageForPath } from "scanner";
import { createReport, LIMITS, type SourceFile } from "scanner/report";
import { HttpError, readBounded } from "./http.js";

export function parseGitHubUrl(input: unknown) {
  if (typeof input !== "string")
    throw new HttpError("Enter a public GitHub repository URL.");
  let url: URL;
  try {
    url = new URL(input.trim());
  } catch {
    throw new HttpError(
      "Enter a valid https://github.com/owner/repository URL.",
    );
  }
  const match = url.pathname.match(
    /^\/([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+?)(?:\.git)?\/?$/,
  );
  if (
    url.protocol !== "https:" ||
    url.hostname !== "github.com" ||
    url.port ||
    url.username ||
    url.password ||
    url.search ||
    url.hash ||
    !match ||
    match[1] === "." ||
    match[1] === ".." ||
    match[2] === "." ||
    match[2] === ".."
  )
    throw new HttpError(
      "Use the repository root URL, such as https://github.com/owner/repository.",
    );
  return { owner: match[1], repo: match[2] };
}

export async function scanRepository(
  input: unknown,
  token?: string,
  fetcher: typeof fetch = fetch,
) {
  const { owner, repo } = parseGitHubUrl(input);
  const base = `https://api.github.com/repos/${owner}/${repo}`;
  const headers = {
    Accept: "application/vnd.github+json",
    "User-Agent": "QoreScan-Evidence",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
  const deadline = AbortSignal.timeout(60000);
  async function json(url: string, maxBytes = 4194304) {
    const response = await fetcher(url, {
      headers,
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.any([deadline, AbortSignal.timeout(12000)]),
    });
    if ([403, 429].includes(response.status))
      throw new HttpError(
        "GitHub rate limit or access restriction. Retry later or configure a public-read GitHub token.",
        429,
      );
    if (response.status === 404)
      throw new HttpError("Public repository or revision not found.", 404);
    if (!response.ok)
      throw new HttpError(`GitHub returned HTTP ${response.status}.`, 502);
    return JSON.parse(await readBounded(response, maxBytes));
  }
  const metadata = await json(base);
  // A server token must never expose a private repository to anonymous visitors.
  if (metadata.private !== false)
    throw new HttpError("Only public repositories can be scanned.", 403);
  const branch = String(metadata.default_branch || "main");
  const revision = await json(`${base}/commits/${encodeURIComponent(branch)}`);
  const commit = String(revision.sha);
  if (!/^[a-f0-9]{40}$/.test(commit))
    throw new HttpError("GitHub returned an invalid commit identifier.", 502);
  const tree = await json(`${base}/git/trees/${commit}?recursive=1`);
  if (tree.truncated)
    throw new HttpError(
      "GitHub truncated this repository tree. Upload a smaller source directory for complete coverage.",
      422,
    );
  if (!Array.isArray(tree.tree))
    throw new HttpError("GitHub returned an invalid file tree.", 502);
  const candidates: { path: string; size?: number }[] = tree.tree.filter(
    (item: { type?: string; path?: string }) =>
      item.type === "blob" &&
      typeof item.path === "string" &&
      getLanguageForPath(item.path) &&
      !shouldIgnorePath(item.path),
  );
  if (!candidates.length)
    throw new HttpError("No supported source files found.", 422);
  if (candidates.length > LIMITS.files)
    throw new HttpError(
      "More than 200 supported files. Upload a smaller selection.",
      422,
    );
  const files: SourceFile[] = [];
  const skipped: { path: string; reason: string }[] = [];
  let total = 0;
  for (let i = 0; i < candidates.length; i += 5) {
    if (deadline.aborted)
      throw new HttpError(
        "Repository scan exceeded its 60-second deadline. Try a smaller repository.",
        504,
      );
    const batch = await Promise.all(
      candidates.slice(i, i + 5).map(async (item) => {
        if (item.size && item.size > LIMITS.fileBytes)
          return { path: item.path, reason: "Exceeds 200 KB" };
        try {
          const raw = `https://raw.githubusercontent.com/${owner}/${repo}/${commit}/${item.path.split("/").map(encodeURIComponent).join("/")}`;
          const response = await fetcher(raw, {
            headers,
            cache: "no-store",
            redirect: "error",
            signal: AbortSignal.any([deadline, AbortSignal.timeout(8000)]),
          });
          if (!response.ok)
            return {
              path: item.path,
              reason: `Download failed (HTTP ${response.status})`,
            };
          return {
            path: item.path,
            content: await readBounded(response, LIMITS.fileBytes),
          };
        } catch {
          return {
            path: item.path,
            reason: "Download failed, timed out, or exceeded size limit",
          };
        }
      }),
    );
    for (const file of batch) {
      if ("content" in file && typeof file.content === "string") {
        total += new TextEncoder().encode(file.content).length;
        if (total > LIMITS.totalBytes)
          throw new HttpError(
            "Combined source exceeds 2 MB. Upload a smaller selection.",
            413,
          );
        files.push({ path: file.path, content: file.content });
      } else
        skipped.push({
          path: file.path,
          reason: file.reason || "Download failed",
        });
    }
  }
  if (!files.length)
    throw new HttpError("No source files could be downloaded.", 422);
  files.sort((a, b) => a.path.localeCompare(b.path));
  const result = scan(files);
  if (!result.coverage?.scanned)
    throw new HttpError("No non-empty supported files were scanned.", 422);
  result.coverage.submitted += skipped.length;
  result.coverage.skipped.push(...skipped);
  result.coverage.complete = result.coverage.complete && !skipped.length;
  return createReport(
    files,
    `${owner}/${repo}`,
    {
      mode: "github",
      repository: `https://github.com/${owner}/${repo}`,
      branch,
      commit,
    },
    result,
  );
}
