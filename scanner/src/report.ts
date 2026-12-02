import { scan, ScanLimitError } from "./engine.js";
import { solidityRules } from "./rules/solidity.js";
import { rustRules } from "./rules/rust.js";
import { jsRules } from "./rules/js.js";
import type { Finding, ScanResult } from "./types.js";

export const ENGINE_VERSION = "2.0.0";
export const RULES = [...solidityRules, ...rustRules, ...jsRules];
export const LIMITS = {
  files: 200,
  fileBytes: 204800,
  totalBytes: 2097152,
  reportBytes: 5000000,
};
export type SourceFile = { path: string; content: string };
export type EvidenceReport = {
  schema: "qorescan/evidence/v1";
  engine: string;
  createdAt: string;
  target: string;
  source: {
    mode: "local" | "github" | "cli";
    repository?: string;
    commit?: string;
    branch?: string;
  };
  files: { path: string; sha256: string; bytes: number }[];
  result: ScanResult;
  limitations: string[];
};
// Receipt pointers are outside the report digest: they are attached after the
// report is anchored and must always be checked against the chain separately.
export type EvidenceReceipt = {
  kind: "native" | "evm";
  chainId: 9800;
  transactionHash?: string;
  registry?: string;
  owner?: string;
};
export type EvidenceBundle = {
  report: EvidenceReport;
  digest: string;
  receipts?: EvidenceReceipt[];
};
export const LIMITATIONS = [
  "Heuristic source inspection, not a security audit or proof of quantum resistance.",
  "No whole-program data flow, dependency resolution, compiled bytecode analysis, or automatic remediation.",
  "A high score means fewer recognised patterns. Undetected cryptography and chain-level exposure may remain.",
  "A report anchor proves integrity and existence, not correctness, code ownership, or auditor endorsement.",
];

export function validateFiles(input: unknown): asserts input is SourceFile[] {
  if (!Array.isArray(input) || !input.length || input.length > LIMITS.files)
    throw new Error("Supply 1–200 source files.");
  let total = 0;
  const paths = new Set<string>();
  for (const f of input) {
    if (
      !f ||
      typeof f.path !== "string" ||
      !f.path.trim() ||
      f.path.length > 500 ||
      typeof f.content !== "string"
    )
      throw new Error(
        "Each file needs a path (up to 500 characters) and text content.",
      );
    const path = f.path.replace(/\\/g, "/");
    if (paths.has(path)) throw new Error(`Duplicate file path: ${path}`);
    paths.add(path);
    const size = new TextEncoder().encode(f.content).length;
    if (size > LIMITS.fileBytes) throw new Error(`${path} exceeds 200 KB.`);
    total += size;
  }
  if (total > LIMITS.totalBytes)
    throw new Error(
      "Combined source exceeds 2 MB. Select a smaller set of files.",
    );
}

// Canonical JSON: sorted object keys, preserved array order, JSON primitives only.
export function canonicalize(value: unknown): string {
  if (value === null || typeof value === "string" || typeof value === "boolean")
    return JSON.stringify(value);
  if (typeof value === "number" && Number.isFinite(value))
    return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(canonicalize).join(",")}]`;
  if (typeof value === "object")
    return `{${Object.entries(value as Record<string, unknown>)
      .filter(([, v]) => v !== undefined)
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
      .map(([k, v]) => `${JSON.stringify(k)}:${canonicalize(v)}`)
      .join(",")}}`;
  throw new Error("Report contains unsupported JSON values.");
}
export async function sha256(text: string): Promise<string> {
  const bytes = await globalThis.crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(text),
  );
  return `0x${Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, "0")).join("")}`;
}
export async function createReport(
  files: SourceFile[],
  target: string,
  source: EvidenceReport["source"] = { mode: "local" },
  result?: ScanResult,
): Promise<EvidenceBundle> {
  validateFiles(files);
  result ??= scan(files);
  if (!result.coverage?.scanned)
    throw new Error("No supported, non-empty source files were scanned.");
  const manifest = await Promise.all(
    files.map(async (f) => ({
      path: f.path.replace(/\\/g, "/"),
      sha256: await sha256(f.content),
      bytes: new TextEncoder().encode(f.content).length,
    })),
  );
  const report: EvidenceReport = {
    schema: "qorescan/evidence/v1",
    engine: ENGINE_VERSION,
    createdAt: new Date().toISOString(),
    target,
    source,
    files: manifest.sort((a, b) =>
      a.path < b.path ? -1 : a.path > b.path ? 1 : 0,
    ),
    result,
    limitations: LIMITATIONS,
  };
  const canonical = canonicalize(report);
  // Reserve room for the envelope and all receipt pointers added after export.
  if (
    new TextEncoder().encode(canonical).byteLength >
    LIMITS.reportBytes - 8192
  ) {
    throw new ScanLimitError(
      "Evidence exceeds 5 MB. Scan a smaller set of files.",
    );
  }
  return { report, digest: await sha256(canonical) };
}
export async function verifyBundle(value: unknown): Promise<EvidenceBundle> {
  if (!value || typeof value !== "object")
    throw new Error("Not a QoreScan evidence bundle.");
  const { report, digest, receipts } = value as EvidenceBundle;
  if (
    !report ||
    report.schema !== "qorescan/evidence/v1" ||
    !/^0x[0-9a-f]{64}$/.test(digest || "") ||
    !Array.isArray(report.files) ||
    !Array.isArray(report.result?.findings) ||
    !report.result?.counts ||
    typeof report.result.score !== "number" ||
    !report.result.coverage ||
    typeof report.target !== "string"
  )
    throw new Error("Invalid evidence report format.");
  const validText = (text: unknown, max = 20000) =>
    typeof text === "string" && text.length <= max;
  const integer = (n: unknown) =>
    typeof n === "number" && Number.isSafeInteger(n) && n >= 0;
  const coverage = report.result.coverage;
  if (
    report.source?.repository &&
    !/^https:\/\/github\.com\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(
      report.source.repository,
    )
  )
    throw new Error("Invalid repository provenance URL.");
  if (report.source?.commit && !/^[a-f0-9]{40}$/.test(report.source.commit))
    throw new Error("Invalid repository commit.");
  if (
    !validText(report.engine, 50) ||
    !validText(report.createdAt, 50) ||
    !Number.isFinite(Date.parse(report.createdAt)) ||
    !validText(report.target, 1000) ||
    !["local", "github", "cli"].includes(report.source?.mode) ||
    !Array.isArray(report.limitations) ||
    !report.limitations.every((t) => validText(t)) ||
    report.files.length > 200 ||
    !report.files.every(
      (f) =>
        validText(f.path, 500) &&
        /^0x[0-9a-f]{64}$/.test(f.sha256) &&
        integer(f.bytes),
    ) ||
    report.result.findings.length > 30000 ||
    !report.result.findings.every(
      (f) =>
        f &&
        validText(f.file, 500) &&
        validText(f.ruleId, 100) &&
        integer(f.line) &&
        f.line > 0 &&
        ["critical", "high", "medium", "low", "info"].includes(f.severity) &&
        [f.title, f.snippet, f.why, f.fix].every((t) => validText(t)),
    ) ||
    !["critical", "high", "medium", "low", "info"].every((s) =>
      integer(report.result.counts[s as keyof typeof report.result.counts]),
    ) ||
    !integer(report.result.score) ||
    report.result.score > 100 ||
    !integer(coverage.submitted) ||
    !integer(coverage.scanned) ||
    coverage.scanned > coverage.submitted ||
    !integer(coverage.lines) ||
    typeof coverage.complete !== "boolean" ||
    !Array.isArray(coverage.languages) ||
    !coverage.languages.every((l) => validText(l, 30)) ||
    !Array.isArray(coverage.skipped) ||
    !coverage.skipped.every(
      (s) => s && validText(s.path, 500) && validText(s.reason, 500),
    )
  )
    throw new Error("Evidence report contains invalid fields.");
  if ((await sha256(canonicalize(report))) !== digest)
    throw new Error(
      "Integrity check failed: the report has changed since its digest was generated.",
    );
  if (
    receipts !== undefined &&
    (!Array.isArray(receipts) ||
      receipts.length > 10 ||
      !receipts.every(
        (r) =>
          r &&
          r.chainId === 9800 &&
          (r.kind === "native"
            ? /^[0-9a-fA-F]{64}$/.test(r.transactionHash || "")
            : r.kind === "evm" &&
              /^0x[0-9a-fA-F]{40}$/.test(r.registry || "") &&
              (!r.transactionHash ||
                /^0x[0-9a-fA-F]{64}$/.test(r.transactionHash))) &&
          (!r.owner || validText(r.owner, 100)),
      ))
  )
    throw new Error(
      "Invalid receipt pointer. Receipt pointers require independent chain verification.",
    );
  return { report, digest, ...(receipts ? { receipts } : {}) };
}
export function posture(result: ScanResult): { label: string; tone: string } {
  if (!result.coverage?.scanned)
    return { label: "No analysis coverage", tone: "muted" };
  if (result.counts.critical || result.counts.high)
    return { label: "Classical exposure detected", tone: "danger" };
  if (result.counts.medium || result.counts.low)
    return { label: "Review authentication paths", tone: "warning" };
  return { label: "No flagged patterns", tone: "success" };
}
export function migrationPlan(findings: Finding[]) {
  const groups = new Map<
    string,
    {
      ruleId: string;
      title: string;
      severity: string;
      occurrences: number;
      files: string[];
      action: string;
      acceptance: string;
    }
  >();
  for (const f of findings.filter((f) => f.severity !== "info")) {
    const g = groups.get(f.ruleId) || {
      ruleId: f.ruleId,
      title: f.title,
      severity: f.severity,
      occurrences: 0,
      files: [],
      action: f.fix,
      acceptance:
        "Test a valid signature, a forged signature, an altered message, and replay across accounts, chains, and contracts. Have the replacement independently reviewed.",
    };
    g.occurrences++;
    if (!g.files.includes(f.file)) g.files.push(f.file);
    groups.set(f.ruleId, g);
  }
  const rank: Record<string, number> = {
    critical: 0,
    high: 1,
    medium: 2,
    low: 3,
  };
  return [...groups.values()].sort(
    (a, b) =>
      rank[a.severity] - rank[b.severity] || a.ruleId.localeCompare(b.ruleId),
  );
}
// Compare occurrences by rule/file/snippet, not line number: moving code is not a fix.
export function compareReports(before: ScanResult, after: ScanResult) {
  const key = (f: Finding) => `${f.file}\0${f.ruleId}\0${f.snippet}`;
  const remaining = new Map<string, Finding[]>();
  for (const finding of before.findings) {
    const identity = key(finding);
    const occurrences = remaining.get(identity);
    if (occurrences) occurrences.push(finding);
    else remaining.set(identity, [finding]);
  }
  const introduced: Finding[] = [];
  let persistent = 0;
  for (const f of after.findings) {
    const matches = remaining.get(key(f));
    if (matches?.length) {
      matches.pop();
      persistent++;
    } else introduced.push(f);
  }
  return {
    resolved: [...remaining.values()].flat(),
    introduced,
    persistent,
    scoreDelta: after.score - before.score,
  };
}
export function toSarif(report: EvidenceReport) {
  const ids = RULES.map((r) => r.id);
  return {
    version: "2.1.0",
    $schema: "https://json.schemastore.org/sarif-2.1.0.json",
    runs: [
      {
        tool: {
          driver: {
            name: "QoreScan",
            version: report.engine,
            rules: RULES.map((r) => ({
              id: r.id,
              shortDescription: { text: r.title },
              fullDescription: { text: r.why },
              help: { text: r.fix },
            })),
          },
        },
        results: report.result.findings.map((f) => ({
          ruleId: f.ruleId,
          ...(ids.includes(f.ruleId)
            ? { ruleIndex: ids.indexOf(f.ruleId) }
            : {}),
          level:
            f.severity === "info"
              ? "note"
              : f.severity === "high" || f.severity === "critical"
                ? "error"
                : "warning",
          message: { text: `${f.title}. ${f.fix}` },
          locations: [
            {
              physicalLocation: {
                artifactLocation: {
                  uri: f.file.split("/").map(encodeURIComponent).join("/"),
                },
                region: { startLine: f.line },
              },
            },
          ],
        })),
      },
    ],
  };
}
