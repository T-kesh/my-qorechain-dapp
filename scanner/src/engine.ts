import type { Finding, Rule, ScanResult } from "./types.js";
import { calculateScore, countSeverities } from "./scoring.js";
import { solidityRules } from "./rules/solidity.js";
import { rustRules } from "./rules/rust.js";
import { jsRules } from "./rules/js.js";

const RULES_BY_LANGUAGE: Record<string, Rule[]> = {
  solidity: solidityRules,
  rust: rustRules,
  js: jsRules,
};

const IGNORED_PATH_PARTS = [
  "node_modules/",
  "target/",
  "dist/",
  "build/",
  ".git/",
  ".next/",
];

const IGNORED_EXTENSIONS = [".test.ts", ".spec.ts", ".t.sol"];

export function shouldIgnorePath(filePath: string): boolean {
  const normalized = filePath.replace(/\\/g, "/").toLowerCase();

  for (const part of IGNORED_PATH_PARTS) {
    if (normalized.includes(part)) {
      return true;
    }
  }

  for (const ext of IGNORED_EXTENSIONS) {
    if (normalized.endsWith(ext)) {
      return true;
    }
  }

  return false;
}

export function getLanguageForPath(
  filePath: string,
): "solidity" | "rust" | "js" | null {
  const normalized = filePath.replace(/\\/g, "/").toLowerCase();

  if (normalized.endsWith(".sol")) {
    return "solidity";
  }
  if (normalized.endsWith(".rs")) {
    return "rust";
  }
  if (
    normalized.endsWith(".ts") ||
    normalized.endsWith(".tsx") ||
    normalized.endsWith(".js") ||
    normalized.endsWith(".jsx") ||
    normalized.endsWith(".mjs")
  ) {
    return "js";
  }

  return null;
}

export function stripComments(content: string): string {
  let result = "";
  const len = content.length;
  let i = 0;

  while (i < len) {
    const ch = content[i];
    const next = i + 1 < len ? content[i + 1] : "";

    // Template literals: `...`
    if (ch === "`") {
      result += "`";
      i++;
      while (i < len) {
        const c = content[i];
        if (c === "\\") {
          result += c;
          i++;
          if (i < len) {
            result += content[i];
            i++;
          }
          continue;
        }
        result += c;
        if (c === "`") {
          i++;
          break;
        }
        i++;
      }
      continue;
    }

    // Double-quoted strings: "..."
    if (ch === '"') {
      result += '"';
      i++;
      while (i < len) {
        const c = content[i];
        if (c === "\\") {
          result += c;
          i++;
          if (i < len) {
            result += content[i];
            i++;
          }
          continue;
        }
        result += c;
        if (c === '"') {
          i++;
          break;
        }
        i++;
      }
      continue;
    }

    // Single-quoted strings: '...'
    if (ch === "'") {
      // Lookahead on the current line for a closing quote to avoid treating Rust lifetimes ('info, 'a) as unclosed strings
      let hasClosing = false;
      let j = i + 1;
      while (j < len && content[j] !== "\n" && content[j] !== "\r") {
        if (content[j] === "\\") {
          j += 2;
          continue;
        }
        if (content[j] === "'") {
          hasClosing = true;
          break;
        }
        j++;
      }

      if (hasClosing) {
        result += "'";
        i++;
        while (i < len) {
          const c = content[i];
          if (c === "\\") {
            result += c;
            i++;
            if (i < len) {
              result += content[i];
              i++;
            }
            continue;
          }
          result += c;
          if (c === "'") {
            i++;
            break;
          }
          i++;
        }
        continue;
      }

      // No closing single quote on this line -> treat as standalone character (e.g. lifetime)
      result += "'";
      i++;
      continue;
    }

    // Line comment: //
    if (ch === "/" && next === "/") {
      result += "  ";
      i += 2;
      while (i < len) {
        const c = content[i];
        if (c === "\n" || c === "\r") {
          break;
        }
        result += " ";
        i++;
      }
      continue;
    }

    // Block comment: /* ... */
    if (ch === "/" && next === "*") {
      result += "  ";
      i += 2;
      while (i < len) {
        if (content[i] === "*" && i + 1 < len && content[i + 1] === "/") {
          result += "  ";
          i += 2;
          break;
        }
        const c = content[i];
        if (c === "\n" || c === "\r") {
          result += c;
        } else {
          result += " ";
        }
        i++;
      }
      continue;
    }

    result += ch;
    i++;
  }

  return result;
}

function buildLineOffsets(content: string): number[] {
  const offsets: number[] = [0];
  for (let i = 0; i < content.length; i++) {
    const ch = content[i];
    if (ch === "\r") {
      if (i + 1 < content.length && content[i + 1] === "\n") {
        i++;
      }
      offsets.push(i + 1);
    } else if (ch === "\n") {
      offsets.push(i + 1);
    }
  }
  return offsets;
}

// Remove literal payloads without shifting offsets. Imports and RPC method strings
// are inspected separately by the rules that explicitly need them.
function maskStrings(content: string): string {
  return content.replace(
    /"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\\r\n])*'|`(?:\\.|[^`\\])*`/g,
    (text) => text.replace(/[^\r\n]/g, " "),
  );
}

function aliasesFor(content: string, ruleId: string): string[] {
  const names: Record<string, string[]> = {
    "JS-001": [
      "verifyMessage",
      "verifyTypedData",
      "recoverAddress",
      "recoverMessageAddress",
    ],
    "JS-003": ["privateKeyToAccount"],
    "SOL-002": ["ECDSA"],
  };
  const allowed = names[ruleId];
  if (!allowed) return [];
  const aliases: string[] = [];
  const imports = /\bimport\s*\{([^}]+)\}\s*from\s*["']([^"']+)["']/g;
  for (const m of content.matchAll(imports)) {
    if (!/^(ethers(?:\/|$)|viem(?:\/|$)|@openzeppelin\/)/.test(m[2])) continue;
    for (const item of m[1].split(",")) {
      const match = item.trim().match(/^(\w+)\s+as\s+(\w+)$/);
      if (match && allowed.includes(match[1])) aliases.push(match[2]);
    }
  }
  return aliases;
}

function findLineNumber(lineOffsets: number[], index: number): number {
  let low = 0;
  let high = lineOffsets.length - 1;
  while (low <= high) {
    const mid = (low + high) >>> 1;
    if (lineOffsets[mid] <= index) {
      low = mid + 1;
    } else {
      high = mid - 1;
    }
  }
  return high + 1;
}

export class ScanLimitError extends Error {}
const MAX_FINDINGS = 5000;
const MAX_SNIPPET_CHARS = 240;

export function scan(files: { path: string; content: string }[]): ScanResult {
  const findings: Finding[] = [];
  const coverage = {
    submitted: files.length,
    scanned: 0,
    lines: 0,
    languages: [] as string[],
    skipped: [] as { path: string; reason: string }[],
    complete: true,
  };
  const paths = new Set<string>();

  for (const file of files) {
    const normalizedPath = file.path.replace(/\\/g, "/");
    if (paths.has(normalizedPath)) {
      coverage.skipped.push({ path: file.path, reason: "Duplicate path" });
      continue;
    }
    paths.add(normalizedPath);
    if (shouldIgnorePath(file.path)) {
      coverage.skipped.push({
        path: file.path,
        reason: "Excluded dependency, build output, or test file",
      });
      continue;
    }

    const lang = getLanguageForPath(file.path);
    if (!lang) {
      coverage.skipped.push({
        path: file.path,
        reason: "Unsupported file type",
      });
      continue;
    }
    if (!file.content.trim()) {
      coverage.skipped.push({ path: file.path, reason: "Empty file" });
      continue;
    }
    coverage.scanned++;
    coverage.lines += file.content.split(/\r\n|\r|\n/).length;
    if (!coverage.languages.includes(lang)) coverage.languages.push(lang);

    const rules = RULES_BY_LANGUAGE[lang] ?? [];
    if (rules.length === 0) {
      continue;
    }

    const stripped = stripComments(file.content);
    const masked = maskStrings(stripped);
    const lineOffsets = buildLineOffsets(file.content);
    const originalLines = file.content.split(/\r\n|\r|\n/);

    // At most one finding per rule per line
    const seenRuleLines = new Set<string>();

    for (const rule of rules) {
      const aliases = aliasesFor(stripped, rule.id);
      const extra = aliases.map((name) =>
        rule.id === "SOL-002"
          ? `\\b${name}\\s*\\.\\s*(?:recover|tryRecover)\\s*\\(`
          : `\\b${name}\\s*\\(`,
      );
      const regex = new RegExp(
        [rule.pattern.source, ...extra].join("|"),
        rule.pattern.flags,
      );
      const needsLiterals = ["JS-002", "JS-004", "JS-005", "SOL-002"].includes(
        rule.id,
      );
      const haystack = needsLiterals ? stripped : masked;
      let match: RegExpExecArray | null;

      while ((match = regex.exec(haystack)) !== null) {
        // An apparent import or call wholly inside a literal is not executable code.
        if (
          needsLiterals &&
          masked[match.index] === " " &&
          stripped[match.index] !== " " &&
          rule.id !== "JS-004"
        )
          continue;
        const line = findLineNumber(lineOffsets, match.index);
        const key = `${rule.id}:${line}`;

        if (!seenRuleLines.has(key)) {
          seenRuleLines.add(key);
          if (findings.length >= MAX_FINDINGS) {
            throw new ScanLimitError(
              "More than 5,000 findings. Scan a smaller set of files.",
            );
          }
          const sourceLine = originalLines[line - 1] ?? "";
          const column = match.index - lineOffsets[line - 1];
          const start = Math.min(
            Math.max(0, column - 60),
            Math.max(0, sourceLine.length - MAX_SNIPPET_CHARS),
          );
          const excerpt = sourceLine
            .slice(start, start + MAX_SNIPPET_CHARS)
            .trim();
          const snippet =
            (start > 0 ? "…" : "") +
            excerpt +
            (start + MAX_SNIPPET_CHARS < sourceLine.length ? "…" : "");

          findings.push({
            ruleId: rule.id,
            file: file.path,
            line,
            snippet,
            severity: rule.severity,
            title: rule.title,
            why: rule.why,
            fix: rule.fix,
          });
        }

        if (match[0].length === 0) {
          regex.lastIndex++;
        }
      }
    }
  }

  findings.sort(
    (a, b) =>
      a.file.localeCompare(b.file) ||
      a.line - b.line ||
      a.ruleId.localeCompare(b.ruleId),
  );

  const score = calculateScore(findings);
  const counts = countSeverities(findings);

  coverage.complete = coverage.scanned > 0 && coverage.skipped.length === 0;
  coverage.languages.sort();
  return { findings, score, counts, coverage };
}
