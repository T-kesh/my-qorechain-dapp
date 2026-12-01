"use client";

import React from "react";
import { Finding } from "../types";
import { Badge } from "../ui/Badge";
import { CodeSnippet } from "./CodeSnippet";
import {
  AlertTriangle,
  ShieldAlert,
  ArrowRightCircle,
  HelpCircle,
  FileCheck2,
  ExternalLink,
} from "lucide-react";

interface FindingDetailProps {
  finding: Finding | null;
}

export function FindingDetail({ finding }: FindingDetailProps) {
  if (!finding) {
    return (
      <div className="h-full rounded-xl border border-charcoal-800 bg-charcoal-900/60 p-8 flex flex-col items-center justify-center text-center">
        <div className="w-10 h-10 rounded-lg bg-charcoal-800 flex items-center justify-center text-zinc-500 mb-3">
          <HelpCircle className="w-5 h-5" />
        </div>
        <h4 className="text-sm font-semibold text-zinc-300">No Finding Selected</h4>
        <p className="text-xs text-zinc-500 mt-1 max-w-xs">
          Select a finding from the list on the left to inspect its cryptographic impact and remediation details.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-charcoal-800 bg-charcoal-900/90 p-5 sm:p-6 space-y-6 shadow-sm">
      {/* Title & Metadata Header */}
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs px-2 py-0.5 rounded bg-charcoal-800 text-zinc-300 border border-charcoal-700 font-semibold">
              {finding.ruleId}
            </span>
            <Badge variant={finding.severity} dot>
              {finding.severity}
            </Badge>
          </div>
          <span className="font-mono text-xs text-zinc-400">
            {finding.file}:{finding.line}
          </span>
        </div>

        <h3 className="text-base sm:text-lg font-bold text-white tracking-tight">
          {finding.title}
        </h3>
      </div>

      {/* Code Snippet Box */}
      <div className="space-y-2">
        <label className="text-xs font-mono text-zinc-400 font-medium">
          Vulnerable Source Location:
        </label>
        <CodeSnippet
          snippet={finding.snippet}
          line={finding.line}
          file={finding.file}
        />
      </div>

      {/* Why It Matters / Cryptographic Impact */}
      <div className="space-y-2">
        <div className="flex items-center gap-2 text-xs font-semibold text-zinc-200">
          <ShieldAlert className="w-4 h-4 text-amber-400" />
          <span>Cryptographic Impact & Quantum Risk:</span>
        </div>
        <div className="p-3.5 rounded-lg bg-charcoal-950/70 border border-charcoal-800 text-xs text-zinc-300 leading-relaxed">
          {finding.why}
        </div>
      </div>

      {/* Remediation & Migration */}
      <div className="space-y-2">
        <div className="flex items-center gap-2 text-xs font-semibold text-zinc-200">
          <ArrowRightCircle className="w-4 h-4 text-qore-blue" />
          <span>Recommended Post-Quantum Migration:</span>
        </div>
        <div className="p-3.5 rounded-lg bg-blue-950/20 border border-blue-500/20 text-xs text-blue-200 leading-relaxed">
          {finding.fix}
        </div>
      </div>

      {/* NIST Standards Reference Footer */}
      <div className="pt-3 border-t border-charcoal-800 flex items-center justify-between text-[11px] font-mono text-zinc-500">
        <span>Framework: NIST PQC Standard (FIPS 204)</span>
        <span className="text-zinc-400">ML-DSA / SLH-DSA Compatible</span>
      </div>
    </div>
  );
}
