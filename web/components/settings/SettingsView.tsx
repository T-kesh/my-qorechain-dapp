"use client";

import React from "react";
import { Settings, ShieldCheck, Key, Terminal, Cpu } from "lucide-react";
import { Badge } from "../ui/Badge";

export function SettingsView() {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="border-b border-charcoal-800 pb-5">
        <h2 className="text-2xl font-bold tracking-tight text-white">
          Security Engine Settings
        </h2>
        <p className="mt-1 text-xs sm:text-sm text-zinc-400 max-w-2xl">
          Engine environment variables, rate-limit configurations, and runtime settings.
        </p>
      </div>

      {/* Engine Status Card */}
      <div className="p-5 rounded-xl border border-charcoal-800 bg-charcoal-900/90 space-y-4 shadow-sm">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Cpu className="w-5 h-5 text-qore-blue" />
            <h3 className="text-sm font-bold text-white">
              QoreScan Cryptanalysis Engine Core
            </h3>
          </div>
          <Badge variant="success" dot>
            Engine Active
          </Badge>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs font-mono">
          <div className="p-3 rounded-lg bg-charcoal-950 border border-charcoal-800">
            <span className="text-zinc-500 block text-[10px] uppercase">Version</span>
            <span className="text-zinc-200 font-semibold mt-0.5 block">v1.0.0</span>
          </div>
          <div className="p-3 rounded-lg bg-charcoal-950 border border-charcoal-800">
            <span className="text-zinc-500 block text-[10px] uppercase">Active Rules</span>
            <span className="text-zinc-200 font-semibold mt-0.5 block">17 Compiled</span>
          </div>
          <div className="p-3 rounded-lg bg-charcoal-950 border border-charcoal-800">
            <span className="text-zinc-500 block text-[10px] uppercase">Exfiltration Risk</span>
            <span className="text-emerald-400 font-semibold mt-0.5 block">0% (Offline)</span>
          </div>
        </div>
      </div>

      {/* GitHub API Configuration Card */}
      <div className="p-5 rounded-xl border border-charcoal-800 bg-charcoal-900/90 space-y-4 shadow-sm">
        <div className="flex items-center gap-2.5">
          <Key className="w-5 h-5 text-amber-400" />
          <h3 className="text-sm font-bold text-white">
            GitHub REST API Authentication
          </h3>
        </div>

        <p className="text-xs text-zinc-400 leading-relaxed">
          Public repository auditing fetches file trees and blobs directly from GitHub. Without authentication, GitHub limits requests to 60 per hour per IP. Adding a Personal Access Token increases your limit to 5,000 requests per hour.
        </p>

        <div className="p-3.5 rounded-lg bg-charcoal-950 border border-charcoal-800 font-mono text-xs text-zinc-300 space-y-2">
          <div className="text-[11px] text-zinc-500">
            # Configure in web/.env or system environment:
          </div>
          <div className="text-qore-blue">
            GITHUB_TOKEN=ghp_yourPersonalAccessTokenHere
          </div>
        </div>
      </div>

      {/* Severity Deduction Weights Table */}
      <div className="p-5 rounded-xl border border-charcoal-800 bg-charcoal-900/90 space-y-3 shadow-sm">
        <h3 className="text-sm font-bold text-white">
          Quantum-Readiness Scoring Formula
        </h3>
        <p className="text-xs text-zinc-400 leading-relaxed">
          Starting from a baseline of 100, deductions are calculated per rule with a cap of 3 occurrences per rule ID to prevent single repetitive violations from skewing analysis.
        </p>

        <div className="overflow-x-auto">
          <table className="w-full text-xs font-mono text-left border-collapse">
            <thead>
              <tr className="border-b border-charcoal-800 text-zinc-500">
                <th className="py-2 px-3">Severity</th>
                <th className="py-2 px-3">Deduction / Rule Occurrence</th>
                <th className="py-2 px-3">Max Deduction</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-charcoal-800/80 text-zinc-300">
              <tr>
                <td className="py-2 px-3 text-red-400 font-semibold">Critical</td>
                <td className="py-2 px-3">-25 pts</td>
                <td className="py-2 px-3">-75 pts</td>
              </tr>
              <tr>
                <td className="py-2 px-3 text-orange-400 font-semibold">High</td>
                <td className="py-2 px-3">-15 pts</td>
                <td className="py-2 px-3">-45 pts</td>
              </tr>
              <tr>
                <td className="py-2 px-3 text-amber-400 font-semibold">Medium</td>
                <td className="py-2 px-3">-7 pts</td>
                <td className="py-2 px-3">-21 pts</td>
              </tr>
              <tr>
                <td className="py-2 px-3 text-sky-400 font-semibold">Low</td>
                <td className="py-2 px-3">-3 pts</td>
                <td className="py-2 px-3">-9 pts</td>
              </tr>
              <tr>
                <td className="py-2 px-3 text-zinc-400 font-semibold">Informational</td>
                <td className="py-2 px-3">0 pts</td>
                <td className="py-2 px-3">0 pts</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
