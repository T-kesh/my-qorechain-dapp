"use client";

import React from "react";
import { Severity } from "../types";

interface SeverityOverviewProps {
  counts: Record<Severity, number>;
  selectedFilter: Severity | "all";
  onSelectFilter: (severity: Severity | "all") => void;
}

export function SeverityOverview({
  counts,
  selectedFilter,
  onSelectFilter,
}: SeverityOverviewProps) {
  const cards: { id: Severity; label: string; count: number; colorClass: string; activeClass: string }[] = [
    {
      id: "critical",
      label: "Critical",
      count: counts.critical || 0,
      colorClass: "text-red-400 group-hover:text-red-300",
      activeClass: "border-red-500/50 bg-red-500/10",
    },
    {
      id: "high",
      label: "High",
      count: counts.high || 0,
      colorClass: "text-orange-400 group-hover:text-orange-300",
      activeClass: "border-orange-500/50 bg-orange-500/10",
    },
    {
      id: "medium",
      label: "Medium",
      count: counts.medium || 0,
      colorClass: "text-amber-400 group-hover:text-amber-300",
      activeClass: "border-amber-500/50 bg-amber-500/10",
    },
    {
      id: "low",
      label: "Low",
      count: counts.low || 0,
      colorClass: "text-sky-400 group-hover:text-sky-300",
      activeClass: "border-sky-500/50 bg-sky-500/10",
    },
    {
      id: "info",
      label: "Informational",
      count: counts.info || 0,
      colorClass: "text-zinc-400 group-hover:text-zinc-300",
      activeClass: "border-zinc-500/50 bg-zinc-500/10",
    },
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
      {cards.map((c) => {
        const isSelected = selectedFilter === c.id;
        return (
          <button
            key={c.id}
            type="button"
            onClick={() => onSelectFilter(isSelected ? "all" : c.id)}
            className={`group text-left p-3 rounded-lg border transition-all ${
              isSelected
                ? c.activeClass
                : "border-charcoal-800 bg-charcoal-900 hover:bg-charcoal-850 hover:border-charcoal-700"
            }`}
          >
            <div className="flex items-center justify-between text-xs font-mono text-zinc-500">
              <span>{c.label}</span>
              {isSelected && (
                <span className="text-[10px] text-qore-blue">Active</span>
              )}
            </div>
            <div className={`text-2xl font-bold font-mono mt-1 ${c.colorClass}`}>
              {c.count}
            </div>
          </button>
        );
      })}
    </div>
  );
}
