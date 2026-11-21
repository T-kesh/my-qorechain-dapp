import type { Finding, Severity } from "./types.js";

export const SEVERITY_WEIGHTS: Record<Severity, number> = {
  critical: 25,
  high: 15,
  medium: 7,
  low: 3,
  info: 0,
};

export function calculateScore(findings: Finding[]): number {
  const ruleCounts = new Map<string, { count: number; severity: Severity }>();

  for (const finding of findings) {
    const entry = ruleCounts.get(finding.ruleId);
    if (entry) {
      entry.count += 1;
    } else {
      ruleCounts.set(finding.ruleId, { count: 1, severity: finding.severity });
    }
  }

  let totalDeduction = 0;
  for (const [, { count, severity }] of ruleCounts) {
    const weight = SEVERITY_WEIGHTS[severity];
    totalDeduction += weight * Math.min(count, 3);
  }

  const score = 100 - totalDeduction;
  return Math.max(0, Math.min(100, score));
}

export function countSeverities(findings: Finding[]): Record<Severity, number> {
  const counts: Record<Severity, number> = {
    critical: 0,
    high: 0,
    medium: 0,
    low: 0,
    info: 0,
  };

  for (const finding of findings) {
    counts[finding.severity] += 1;
  }

  return counts;
}
