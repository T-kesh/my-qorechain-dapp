"use client";

import React from "react";
import { Globe, Info, ExternalLink } from "lucide-react";
import { GithubIcon } from "../ui/Icons";

interface GithubInputProps {
  url: string;
  onUrlChange: (url: string) => void;
}

export function GithubInput({ url, onUrlChange }: GithubInputProps) {
  const sampleRepos = [
    "OpenZeppelin/openzeppelin-contracts",
    "compound-finance/compound-protocol",
  ];

  return (
    <div className="space-y-4">
      {/* URL Input Box */}
      <div className="space-y-2">
        <label className="block text-xs font-medium text-zinc-300">
          Public GitHub Repository URL
        </label>
        <div className="relative rounded-lg border border-charcoal-700 bg-charcoal-900 focus-within:border-qore-blue/60 focus-within:ring-1 focus-within:ring-qore-blue/40 transition flex items-center">
          <div className="pl-3.5 pr-2 text-zinc-500">
            <GithubIcon className="w-4 h-4" />
          </div>
          <input
            type="text"
            value={url}
            onChange={(e) => onUrlChange(e.target.value)}
            placeholder="https://github.com/owner/repository"
            className="w-full py-3 pr-4 bg-transparent text-xs sm:text-sm text-zinc-200 placeholder:text-zinc-600 focus:outline-none font-mono"
          />
        </div>
      </div>

      {/* Quick Example Links */}
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="text-zinc-500 text-[11px]">Popular Targets:</span>
        {sampleRepos.map((repo) => (
          <button
            key={repo}
            type="button"
            onClick={() => onUrlChange(`https://github.com/${repo}`)}
            className="text-[11px] font-mono px-2 py-0.5 rounded bg-charcoal-850 hover:bg-charcoal-800 text-zinc-400 hover:text-zinc-200 border border-charcoal-750 transition"
          >
            {repo}
          </button>
        ))}
      </div>

      {/* Info Card */}
      <div className="p-3.5 rounded-lg bg-charcoal-900/80 border border-charcoal-800 text-xs text-zinc-400 space-y-2">
        <div className="flex items-center gap-2 font-medium text-zinc-300">
          <Info className="w-3.5 h-3.5 text-qore-blue" />
          <span>Automated Repository Ingestion</span>
        </div>
        <p className="text-[11px] text-zinc-400 leading-relaxed">
          QoreScan recursively traverses the repository's default branch via the GitHub REST API. Limits: max 200 files, max 200 KB per file. Non-source files, tests, and build directories (<code className="text-zinc-300">node_modules/</code>, <code className="text-zinc-300">target/</code>, <code className="text-zinc-300">dist/</code>) are skipped automatically.
        </p>
      </div>
    </div>
  );
}
