"use client";

import React, { useState } from "react";
import { Finding } from "../types";
import { ChevronDown, Info, ShieldCheck, Check } from "lucide-react";
import { CodeSnippet } from "./CodeSnippet";

interface InformationalSectionProps {
  findings: Finding[];
}

export function InformationalSection({ findings }: InformationalSectionProps) {
  const [isOpen, setIsOpen] = useState(false);
  const infoFindings = findings.filter((f) => f.severity === "info");

  if (infoFindings.length === 0) return null;

  return (
    <div className="rounded-xl border border-charcoal-800 bg-charcoal-900/60 overflow-hidden shadow-sm">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between p-4 text-left hover:bg-charcoal-850/60 transition"
      >
        <div className="flex items-center gap-2.5">
          <div className="w-6 h-6 rounded-md bg-charcoal-800 flex items-center justify-center text-zinc-400">
            <Info className="w-3.5 h-3.5" />
          </div>
          <div>
            <div className="text-xs font-semibold text-zinc-200">
              Informational Cryptographic Primitives ({infoFindings.length})
            </div>
            <div className="text-[11px] text-zinc-500 font-mono">
              Does not affect quantum-readiness score • Grover&apos;s Algorithm Evaluation
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs font-mono text-zinc-500">
          <span>{isOpen ? "Collapse" : "Expand"}</span>
          <ChevronDown
            className={`w-4 h-4 transition-transform duration-200 ${
              isOpen ? "rotate-180" : ""
            }`}
          />
        </div>
      </button>

      {isOpen && (
        <div className="p-4 border-t border-charcoal-800/80 bg-charcoal-950/40 space-y-4">
          {/* Grover Explanation Card */}
          <div className="p-3.5 rounded-lg bg-charcoal-900 border border-charcoal-800 text-xs text-zinc-400 space-y-1.5">
            <div className="flex items-center gap-1.5 font-medium text-emerald-400">
              <ShieldCheck className="w-4 h-4" />
              <span>Why Hashing Does Not Lower Your Quantum Score</span>
            </div>
            <p className="text-[11px] leading-relaxed text-zinc-400">
              Symmetric hashing algorithms (like Keccak-256 and SHA-256) are fundamentally different from asymmetric curve math. Shor&apos;s algorithm cannot break them. Grover&apos;s algorithm only yields a quadratic speedup (halving effective security bits from 256 to 128), which remains cryptographically secure against all practical attacks.
            </p>
          </div>

          {/* List of Informational Findings */}
          <div className="space-y-3">
            {infoFindings.map((finding, idx) => (
              <div
                key={idx}
                className="p-3 rounded-lg border border-charcoal-800 bg-charcoal-900/90 text-xs space-y-2"
              >
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="font-semibold text-zinc-300">
                    {finding.ruleId} — {finding.title}
                  </span>
                  <span className="text-zinc-500">
                    {finding.file}:{finding.line}
                  </span>
                </div>

                <div className="p-2 rounded bg-charcoal-950 font-mono text-[11px] text-zinc-300 overflow-x-auto">
                  <code>{finding.snippet}</code>
                </div>

                <p className="text-[11px] text-zinc-400">{finding.why}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
