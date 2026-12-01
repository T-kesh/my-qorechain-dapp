export type Severity = "critical" | "high" | "medium" | "low" | "info";

export interface Finding {
  ruleId: string;
  file: string;
  line: number;
  snippet: string;
  severity: Severity;
  title: string;
  why: string;
  fix: string;
}

export interface ScanResult {
  findings: Finding[];
  score: number;
  counts: Record<Severity, number>;
  fileCount?: number;
  repo?: string;
  branch?: string;
}

export interface AuditRecord {
  id: string;
  timestamp: string;
  targetName: string;
  targetType: "paste" | "upload" | "github";
  fileCount: number;
  score: number;
  counts: Record<Severity, number>;
  result: ScanResult;
}

export type ActiveNav = "workspace" | "history" | "rules" | "docs" | "settings";
export type ScanTab = "paste" | "upload" | "github";
export type Language = "solidity" | "rust" | "js";
