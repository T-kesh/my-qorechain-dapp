export type Severity = "critical" | "high" | "medium" | "low" | "info";

export type Rule = {
  id: string;
  language: "solidity" | "rust" | "js";
  title: string;
  severity: Severity;
  pattern: RegExp; // must be global
  why: string; // plain-English explanation
  fix: string; // migration advice
};

export type Finding = {
  ruleId: string;
  file: string;
  line: number;
  snippet: string;
  severity: Severity;
  title: string;
  why: string;
  fix: string;
};

export type ScanResult = {
  findings: Finding[];
  score: number;
  counts: Record<Severity, number>;
  coverage?: {
    submitted: number;
    scanned: number;
    lines: number;
    languages: string[];
    skipped: { path: string; reason: string }[];
    complete: boolean;
  };
};
