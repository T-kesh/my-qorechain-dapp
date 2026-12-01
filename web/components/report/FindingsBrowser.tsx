"use client";

import React, { useState } from "react";
import { Finding, Severity } from "../types";
import { Badge } from "../ui/Badge";
import { Search, Filter } from "lucide-react";

interface FindingsBrowserProps {
  findings: Finding[];
  selectedFinding: Finding | null;
  onSelectFinding: (finding: Finding) => void;
  severityFilter: Severity | "all";
  onFilterChange: (severity: Severity | "all") => void;
}

export function FindingsBrowser({
  findings,
  selectedFinding,
  onSelectFinding,
  severityFilter,
  onFilterChange,
}: FindingsBrowserProps) {
  const [searchQuery, setSearchQuery] = useState("");

  // Exclude info findings from the primary list (they are shown in the collapsible section)
  const nonInfoFindings = findings.filter((f) => f.severity !== "info");

  const filtered = nonInfoFindings.filter((f) => {
    if (severityFilter !== "all" && f.severity !== severityFilter) {
      return false;
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        f.ruleId.toLowerCase().includes(q) ||
        f.title.toLowerCase().includes(q) ||
        f.file.toLowerCase().includes(q) ||
        f.snippet.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="rounded-xl border border-charcoal-800 bg-charcoal-900/90 overflow-hidden shadow-sm flex flex-col h-[560px]">
      {/* Search & Filter Header */}
      <div className="p-3 border-b border-charcoal-800 bg-charcoal-950/60 space-y-2">
        <div className="relative">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search findings (rule, file, function)..."
            className="w-full pl-8 pr-3 py-1.5 text-xs font-mono rounded-md bg-charcoal-900 border border-charcoal-800 text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:border-qore-blue/60"
          />
        </div>

        {/* Severity Filter Pills */}
        <div className="flex items-center gap-1 overflow-x-auto pb-1 text-[11px] font-mono">
          {(["all", "critical", "high", "medium", "low"] as const).map((sev) => {
            const count =
              sev === "all"
                ? nonInfoFindings.length
                : nonInfoFindings.filter((f) => f.severity === sev).length;
            if (sev !== "all" && count === 0) return null;
            const isSelected = severityFilter === sev;
            return (
              <button
                key={sev}
                type="button"
                onClick={() => onFilterChange(sev)}
                className={`px-2 py-0.5 rounded transition ${
                  isSelected
                    ? "bg-charcoal-800 text-white font-semibold border border-charcoal-700"
                    : "text-zinc-500 hover:text-zinc-300"
                }`}
              >
                {sev.toUpperCase()} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Findings List */}
      <div className="flex-1 overflow-y-auto divide-y divide-charcoal-800/80">
        {filtered.length === 0 ? (
          <div className="p-8 text-center text-xs text-zinc-500 font-mono">
            No matching findings found.
          </div>
        ) : (
          filtered.map((item, idx) => {
            const isSelected =
              selectedFinding?.ruleId === item.ruleId &&
              selectedFinding?.line === item.line &&
              selectedFinding?.file === item.file;

            return (
              <button
                key={`${item.ruleId}-${item.file}-${item.line}-${idx}`}
                type="button"
                onClick={() => onSelectFinding(item)}
                className={`w-full text-left p-3.5 transition flex flex-col gap-1.5 ${
                  isSelected
                    ? "bg-charcoal-800/90 border-l-2 border-l-qore-blue"
                    : "hover:bg-charcoal-850/50 border-l-2 border-l-transparent"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[11px] font-semibold text-zinc-300">
                      {item.ruleId}
                    </span>
                    <Badge variant={item.severity} size="sm">
                      {item.severity}
                    </Badge>
                  </div>
                  <span className="font-mono text-[11px] text-zinc-500 truncate max-w-[140px]">
                    {item.file}:{item.line}
                  </span>
                </div>

                <div className="text-xs font-medium text-zinc-200 line-clamp-1">
                  {item.title}
                </div>

                <div className="font-mono text-[11px] text-zinc-500 truncate bg-charcoal-950/60 px-2 py-0.5 rounded border border-charcoal-850">
                  {item.snippet}
                </div>
              </button>
            );
          })
        )}
      </div>

      {/* Footer Info */}
      <div className="px-3.5 py-2 border-t border-charcoal-800 bg-charcoal-950/50 flex items-center justify-between text-[11px] font-mono text-zinc-500">
        <span>Showing {filtered.length} of {nonInfoFindings.length} issues</span>
        <span>Shor Impact</span>
      </div>
    </div>
  );
}
