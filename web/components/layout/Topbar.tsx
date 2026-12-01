"use client";

import React from "react";
import {
  Menu,
  ShieldCheck,
  Download,
  Share2,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import { ActiveNav, ScanResult } from "../types";
import { Button } from "../ui/Button";

interface TopbarProps {
  activeNav: ActiveNav;
  hasActiveReport: boolean;
  onOpenMobileSidebar: () => void;
  onNewScan: () => void;
  onExportJson?: () => void;
  currentReport?: ScanResult | null;
  targetName?: string;
}

export function Topbar({
  activeNav,
  hasActiveReport,
  onOpenMobileSidebar,
  onNewScan,
  onExportJson,
  currentReport,
  targetName,
}: TopbarProps) {
  const getContextTitle = () => {
    if (activeNav === "history") return "Audit History";
    if (activeNav === "rules") return "Post-Quantum Cryptographic Rules";
    if (activeNav === "docs") return "NIST Post-Quantum Standards & Migration";
    if (activeNav === "settings") return "Security Engine Settings";
    if (hasActiveReport) {
      return `Audit Report ${targetName ? `— ${targetName}` : ""}`;
    }
    return "Security Intelligence Workspace";
  };

  return (
    <header className="h-14 border-b border-charcoal-800 bg-charcoal-900/80 backdrop-blur-md px-4 sm:px-6 flex items-center justify-between sticky top-0 z-30">
      {/* Left Context & Breadcrumbs */}
      <div className="flex items-center gap-3">
        <button
          onClick={onOpenMobileSidebar}
          className="lg:hidden p-1.5 rounded-md text-zinc-400 hover:text-zinc-200 hover:bg-charcoal-800 transition"
          aria-label="Toggle navigation"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2 text-xs">
          <span className="text-zinc-500 font-mono hidden sm:inline">QoreScan</span>
          <span className="text-zinc-600 hidden sm:inline">/</span>
          <span className="font-medium text-zinc-200 tracking-tight">
            {getContextTitle()}
          </span>
        </div>
      </div>

      {/* Right Actions & Status */}
      <div className="flex items-center gap-2.5">
        {/* Subtle Engine Status Indicator */}
        <div className="hidden md:flex items-center gap-2 px-2.5 py-1 rounded-md bg-charcoal-850 border border-charcoal-800 text-[11px] font-mono text-zinc-400">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
          <span>Shor-Resistance Engine</span>
        </div>

        {hasActiveReport && (
          <>
            <Button
              variant="secondary"
              size="sm"
              icon={<RotateCcw className="w-3.5 h-3.5" />}
              onClick={onNewScan}
            >
              New Scan
            </Button>
            {onExportJson && (
              <Button
                variant="subtle"
                size="sm"
                icon={<Download className="w-3.5 h-3.5" />}
                onClick={onExportJson}
              >
                Export JSON
              </Button>
            )}
          </>
        )}
      </div>
    </header>
  );
}
