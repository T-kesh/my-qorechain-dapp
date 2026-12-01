import { NextResponse } from "next/server";
import { scan } from "scanner";

const SUPPORTED_EXTS = [".sol", ".rs", ".ts", ".tsx", ".js", ".jsx", ".mjs"];
const MAX_FILES = 200;
const MAX_FILE_SIZE_BYTES = 200 * 1024; // 200 KB

function parseGitHubUrl(urlStr: string): { owner: string; repo: string } | null {
  try {
    const trimmed = urlStr.trim();
    const match = trimmed.match(
      /^https?:\/\/(?:www\.)?github\.com\/([a-zA-Z0-9_.-]+)\/([a-zA-Z0-9_.-]+?)(?:\.git|\/.*)?$/
    );
    if (!match) return null;
    return { owner: match[1], repo: match[2] };
  } catch {
    return null;
  }
}

function shouldSkipPath(path: string): boolean {
  const normalized = path.replace(/\\/g, "/").toLowerCase();
  const ignoredSegments = [
    "node_modules/",
    "target/",
    "dist/",
    "build/",
    ".git/",
    ".next/",
  ];
  return ignoredSegments.some((seg) => normalized.includes(seg));
}

function isSupportedExtension(path: string): boolean {
  const extIndex = path.lastIndexOf(".");
  if (extIndex === -1) return false;
  const ext = path.slice(extIndex).toLowerCase();
  return SUPPORTED_EXTS.includes(ext);
}

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const { url } = body;

    if (!url || typeof url !== "string") {
      return NextResponse.json(
        { error: "Invalid URL: Please provide a valid GitHub repository URL." },
        { status: 400 }
      );
    }

    const parsed = parseGitHubUrl(url);
    if (!parsed) {
      return NextResponse.json(
        {
          error:
            "Invalid GitHub URL: Expected format like 'https://github.com/owner/repository'.",
        },
        { status: 400 }
      );
    }

    const { owner, repo } = parsed;
    const token = process.env.GITHUB_TOKEN?.trim();

    const headers: Record<string, string> = {
      Accept: "application/vnd.github.v3+json",
      "User-Agent": "Quantum-Readiness-Scanner-App",
    };
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }

    // 1. Fetch repository details (to get default branch and verify existence)
    const repoRes = await fetch(`https://api.github.com/repos/${owner}/${repo}`, {
      headers,
      signal: AbortSignal.timeout(15000),
    });

    if (repoRes.status === 404) {
      return NextResponse.json(
        {
          error: `Repository '${owner}/${repo}' was not found. Please verify the URL and confirm the repository is public.`,
        },
        { status: 404 }
      );
    }

    if (repoRes.status === 403 || repoRes.status === 429) {
      return NextResponse.json(
        {
          error:
            "GitHub API rate limit exceeded. Please wait a while or configure a GITHUB_TOKEN in web/.env for higher limits.",
        },
        { status: 429 }
      );
    }

    if (!repoRes.ok) {
      return NextResponse.json(
        {
          error: `Failed to fetch repository metadata from GitHub (HTTP ${repoRes.status}).`,
        },
        { status: repoRes.status }
      );
    }

    const repoData = await repoRes.json();
    const defaultBranch = repoData.default_branch || "main";

    // 2. Fetch git tree recursively
    const treeRes = await fetch(
      `https://api.github.com/repos/${owner}/${repo}/git/trees/${defaultBranch}?recursive=1`,
      { headers, signal: AbortSignal.timeout(15000) }
    );

    if (treeRes.status === 403 || treeRes.status === 429) {
      return NextResponse.json(
        {
          error:
            "GitHub API rate limit exceeded while reading git tree. Please configure a GITHUB_TOKEN.",
        },
        { status: 429 }
      );
    }

    if (!treeRes.ok) {
      return NextResponse.json(
        {
          error: `Failed to fetch repository file tree (HTTP ${treeRes.status}).`,
        },
        { status: treeRes.status }
      );
    }

    const treeData = await treeRes.json();
    if (!treeData.tree || !Array.isArray(treeData.tree)) {
      return NextResponse.json(
        { error: "Repository tree is empty or could not be parsed." },
        { status: 400 }
      );
    }

    // 3. Filter files
    interface TreeItem {
      path: string;
      type: string;
      size?: number;
      url?: string;
    }

    const matchingItems: TreeItem[] = treeData.tree.filter((item: TreeItem) => {
      if (item.type !== "blob") return false;
      if (shouldSkipPath(item.path)) return false;
      return isSupportedExtension(item.path);
    });

    if (matchingItems.length > MAX_FILES) {
      return NextResponse.json(
        {
          error: `Repository contains ${matchingItems.length} matching files, exceeding the limit of ${MAX_FILES} files. Please select a smaller repository.`,
        },
        { status: 400 }
      );
    }

    if (matchingItems.length === 0) {
      return NextResponse.json(
        {
          error:
            "No supported files (.sol, .rs, .ts, .tsx, .js, .jsx, .mjs) found in this repository.",
        },
        { status: 400 }
      );
    }

    // 4. Fetch raw content for each file (up to 200 KB per file)
    const filesToScan: { path: string; content: string }[] = [];
    const validItems = matchingItems.filter(
      (item) => typeof item.size === "undefined" || item.size <= MAX_FILE_SIZE_BYTES
    );

    // Fetch in batches of 10
    const BATCH_SIZE = 10;
    for (let i = 0; i < validItems.length; i += BATCH_SIZE) {
      const batch = validItems.slice(i, i + BATCH_SIZE);
      const results = await Promise.all(
        batch.map(async (item) => {
          try {
            // First try raw.githubusercontent.com
            const rawUrl = `https://raw.githubusercontent.com/${owner}/${repo}/${defaultBranch}/${item.path}`;
            const rawHeaders: Record<string, string> = {};
            if (token) rawHeaders["Authorization"] = `Bearer ${token}`;

            const res = await fetch(rawUrl, {
              headers: rawHeaders,
              signal: AbortSignal.timeout(10000),
            });
            if (res.ok) {
              const text = await res.text();
              // Check byte size in case size wasn't in tree
              if (Buffer.byteLength(text, "utf8") <= MAX_FILE_SIZE_BYTES) {
                return { path: item.path, content: text };
              }
              return null;
            }

            // Fallback to GitHub API raw media
            const apiRes = await fetch(
              `https://api.github.com/repos/${owner}/${repo}/contents/${item.path}?ref=${defaultBranch}`,
              {
                headers: {
                  ...headers,
                  Accept: "application/vnd.github.raw+json",
                },
                signal: AbortSignal.timeout(10000),
              }
            );

            if (apiRes.ok) {
              const text = await apiRes.text();
              if (Buffer.byteLength(text, "utf8") <= MAX_FILE_SIZE_BYTES) {
                return { path: item.path, content: text };
              }
            }
            return null;
          } catch {
            return null;
          }
        })
      );

      for (const r of results) {
        if (r) filesToScan.push(r);
      }
    }

    if (filesToScan.length === 0) {
      return NextResponse.json(
        {
          error:
            "Could not download any supported files under 200 KB from this repository.",
        },
        { status: 400 }
      );
    }

    // 5. Run scanner
    const result = scan(filesToScan);
    return NextResponse.json({
      ...result,
      fileCount: filesToScan.length,
      repo: `${owner}/${repo}`,
      branch: defaultBranch,
    });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to scan GitHub repository.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
