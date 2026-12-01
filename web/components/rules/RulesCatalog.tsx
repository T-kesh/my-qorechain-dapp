"use client";

import React, { useState, useMemo } from "react";
import { solidityRules, rustRules, jsRules } from "scanner";
import { Badge } from "../ui/Badge";

const ALL_RULES = [...solidityRules, ...rustRules, ...jsRules];

export function RulesCatalog() {
  const [selectedLang, setSelectedLang] = useState<"all" | "solidity" | "rust" | "js">("all");

  const filteredRules = useMemo(
    () => ALL_RULES.filter((r) => selectedLang === "all" || r.language === selectedLang),
    [selectedLang]
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="border-b border-charcoal-800 pb-5">
        <h2 className="text-2xl font-bold tracking-tight text-white">
          Post-Quantum Detection Rules
        </h2>
        <p className="mt-1 text-xs sm:text-sm text-zinc-400 max-w-2xl">
          Live inventory of static cryptanalysis rules imported directly from the QoreScan scanner engine.
        </p>

        {/* Language Tabs */}
        <div className="flex flex-wrap items-center gap-2 mt-4">
          {(["all", "solidity", "rust", "js"] as const).map((lang) => (
            <button
              key={lang}
              type="button"
              onClick={() => setSelectedLang(lang)}
              className={`px-3 py-1.5 rounded-md text-xs font-mono transition ${
                selectedLang === lang
                  ? "bg-charcoal-800 text-white font-semibold border border-charcoal-700"
                  : "text-zinc-400 hover:text-zinc-200 hover:bg-charcoal-850"
              }`}
            >
              {lang === "all"
                ? `All Rules (${ALL_RULES.length})`
                : lang === "solidity"
                ? `Solidity (${solidityRules.length})`
                : lang === "rust"
                ? `Rust (${rustRules.length})`
                : `JavaScript / TS (${jsRules.length})`}
            </button>
          ))}
        </div>
      </div>

      {/* Rules Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredRules.map((rule) => (
          <div
            key={rule.id}
            className="p-5 rounded-xl border border-charcoal-800 bg-charcoal-900/90 hover:border-charcoal-700 transition space-y-3 shadow-xs"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-charcoal-800 text-zinc-300 border border-charcoal-700">
                  {rule.id}
                </span>
                <span className="font-mono text-[10px] uppercase text-zinc-500">
                  {rule.language}
                </span>
              </div>
              <Badge variant={rule.severity} size="sm">
                {rule.severity}
              </Badge>
            </div>

            <h4 className="text-sm font-semibold text-zinc-100">{rule.title}</h4>

            <div className="p-2 rounded bg-charcoal-950 font-mono text-[11px] text-zinc-400 border border-charcoal-850 truncate" title={rule.pattern.source}>
              <code>/{rule.pattern.source}/{rule.pattern.flags}</code>
            </div>

            <p className="text-xs text-zinc-400 leading-relaxed">{rule.why}</p>

            <div className="p-2.5 rounded bg-charcoal-950/60 border border-charcoal-800/80 text-[11px] text-zinc-300">
              <strong className="text-qore-blue">Fix:</strong> {rule.fix}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
