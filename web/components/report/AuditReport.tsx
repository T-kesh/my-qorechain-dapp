"use client";

import React, { useState, useEffect } from "react";
import { ScanResult, Finding, Severity } from "../types";
import { ReportHeader } from "./ReportHeader";
import { ReadinessScore } from "./ReadinessScore";
import { SeverityOverview } from "./SeverityOverview";
import { FindingsBrowser } from "./FindingsBrowser";
import { FindingDetail } from "./FindingDetail";
import { InformationalSection } from "./InformationalSection";
import { ShieldCheck, CheckCircle2 } from "lucide-react";

interface AuditReportProps {
  result: ScanResult;
  targetName: string;
  onBack: () => void;
}

export function AuditReport({ result, targetName, onBack }: AuditReportProps) {
  const [selectedFinding, setSelectedFinding] = useState<Finding | null>(null);
  const [severityFilter, setSeverityFilter] = useState<Severity | "all">("all");

  const nonInfoFindings = result.findings.filter((f) => f.severity !== "info");

  // Automatically select the first non-info finding on mount or when findings change
  useEffect(() => {
    if (nonInfoFindings.length > 0) {
      setSelectedFinding(nonInfoFindings[0]);
    } else {
      setSelectedFinding(null);
    }
  }, [result]);

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Top Header */}
      <ReportHeader
        targetName={targetName}
        fileCount={result.fileCount || 1}
        score={result.score}
        onBack={onBack}
      />

      {/* Score & Risk Overview Banner */}
      <ReadinessScore
        score={result.score}
        totalFindings={nonInfoFindings.length}
      />

      {/* Severity Filter Metric Cards */}
      <SeverityOverview
        counts={result.counts}
        selectedFilter={severityFilter}
        onSelectFilter={(sev) => setSeverityFilter(sev)}
      />

      {/* Empty State: 0 Vulnerabilities */}
      {nonInfoFindings.length === 0 ? (
        <div className="rounded-xl border border-charcoal-800 bg-charcoal-900/60 p-12 text-center space-y-3">
          <div className="w-14 h-14 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto">
            <ShieldCheck className="w-8 h-8" />
          </div>
          <h3 className="text-lg font-bold text-white tracking-tight">
            No Quantum-Vulnerable Patterns Found
          </h3>
          <p className="text-xs text-zinc-400 max-w-md mx-auto leading-relaxed">
            All evaluated source files are free from classical elliptic curve signatures (ECDSA, Ed25519) and pairing precompiles vulnerable to Shor's algorithm.
          </p>
        </div>
      ) : (
        /* Two-Column Findings Workspace */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left Column: Interactive Findings List */}
          <div className="lg:col-span-5">
            <FindingsBrowser
              findings={result.findings}
              selectedFinding={selectedFinding}
              onSelectFinding={setSelectedFinding}
              severityFilter={severityFilter}
              onFilterChange={setSeverityFilter}
            />
          </div>

          {/* Right Column: Selected Finding Deep Dive */}
          <div className="lg:col-span-7">
            <FindingDetail finding={selectedFinding} />
          </div>
        </div>
      )}

      {/* Collapsible Informational Findings */}
      <InformationalSection findings={result.findings} />
    </div>
  );
}
