"use client";

import React from "react";
import { ScanTab, Language } from "../types";
import { CodeInput } from "./CodeInput";
import { FileUploader } from "./FileUploader";
import { GithubInput } from "./GithubInput";
import { Button } from "../ui/Button";
import { GithubIcon } from "../ui/Icons";
import {
  Code,
  UploadCloud,
  Play,
  ShieldCheck,
  AlertTriangle,
  Zap,
} from "lucide-react";

interface FileItem {
  path: string;
  content: string;
  size?: number;
}

interface ScanWorkspaceProps {
  activeTab: ScanTab;
  onTabChange: (tab: ScanTab) => void;
  language: Language;
  onLanguageChange: (lang: Language) => void;
  code: string;
  onCodeChange: (code: string) => void;
  onResetSample: () => void;
  uploadedFiles: FileItem[];
  onAddFiles: (files: FileItem[]) => void;
  onRemoveFile: (index: number) => void;
  onClearFiles: () => void;
  githubUrl: string;
  onGithubUrlChange: (url: string) => void;
  isLoading: boolean;
  onRunScan: () => void;
  errorMessage: string | null;
}

export function ScanWorkspace({
  activeTab,
  onTabChange,
  language,
  onLanguageChange,
  code,
  onCodeChange,
  onResetSample,
  uploadedFiles,
  onAddFiles,
  onRemoveFile,
  onClearFiles,
  githubUrl,
  onGithubUrlChange,
  isLoading,
  onRunScan,
  errorMessage,
}: ScanWorkspaceProps) {
  const tabs = [
    { id: "paste" as ScanTab, label: "Paste Code", icon: Code },
    {
      id: "upload" as ScanTab,
      label: "Upload Files",
      icon: UploadCloud,
      count: uploadedFiles.length > 0 ? uploadedFiles.length : undefined,
    },
    { id: "github" as ScanTab, label: "GitHub Repo", icon: GithubIcon },
  ];

  return (
    <div className="space-y-6">
      {/* Workspace Header */}
      <div className="relative border-b border-charcoal-800 pb-5">
        <div className="pointer-events-none absolute -top-6 -left-6 w-64 h-32 bg-qore-blue/10 blur-3xl rounded-full" />
        <div className="flex items-center gap-2 mb-2">
          <span className="px-2 py-0.5 rounded text-[10px] font-mono uppercase bg-qore-blue/15 text-qore-blue border border-qore-blue/30 font-semibold tracking-wider">
            Static Cryptanalysis
          </span>
          <span className="text-zinc-500 text-xs">•</span>
          <span className="text-xs text-zinc-400 font-mono">Shor-Defense Framework</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
          Security Intelligence
        </h1>
        <p className="mt-1.5 text-xs sm:text-sm text-zinc-400 max-w-2xl leading-relaxed">
          Analyze your smart contract and dApp codebase for classical cryptographic algorithms (ECDSA, Ed25519, pairing precompiles) vulnerable to Shor&apos;s algorithm.
        </p>
      </div>

      {/* Main Analysis Card */}
      <div className="rounded-xl border border-charcoal-800 bg-charcoal-900/90 shadow-sm overflow-hidden">
        {/* Segmented Tab Navigation Header */}
        <div className="flex border-b border-charcoal-800 bg-charcoal-950/70 p-1.5 gap-1.5">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onTabChange(tab.id)}
                className={`flex-1 py-2 px-3 rounded-md text-xs font-medium transition-all flex items-center justify-center gap-2 ${
                  isActive
                    ? "bg-charcoal-850 text-white shadow-xs border border-charcoal-700/80"
                    : "text-zinc-400 hover:text-zinc-200 hover:bg-charcoal-900"
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? "text-qore-blue" : "text-zinc-500"}`} />
                <span>{tab.label}</span>
                {typeof tab.count === "number" && (
                  <span className="ml-1 px-1.5 py-0.2 rounded-full text-[10px] font-mono bg-charcoal-750 text-zinc-300">
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Tab Content Body */}
        <div className="p-5 sm:p-6">
          {activeTab === "paste" && (
            <CodeInput
              language={language}
              onLanguageChange={onLanguageChange}
              code={code}
              onCodeChange={onCodeChange}
              onResetSample={onResetSample}
              onSubmitShortcut={onRunScan}
            />
          )}

          {activeTab === "upload" && (
            <FileUploader
              files={uploadedFiles}
              onAddFiles={onAddFiles}
              onRemoveFile={onRemoveFile}
              onClearFiles={onClearFiles}
            />
          )}

          {activeTab === "github" && (
            <GithubInput
              url={githubUrl}
              onUrlChange={onGithubUrlChange}
            />
          )}

          {/* Error Banner */}
          {errorMessage && (
            <div className="mt-5 p-3.5 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-xs flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5 text-red-400" />
              <div>
                <span className="font-semibold block mb-0.5">Scan Notice</span>
                <span className="text-red-300/90">{errorMessage}</span>
              </div>
            </div>
          )}

          {/* Action Footer */}
          <div className="mt-6 pt-4 border-t border-charcoal-800/80 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-[11px] font-mono text-zinc-500">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-500/80" />
              <span>Offline static analysis • 100% confidential • Zero telemetry</span>
            </div>

            <Button
              variant="primary"
              size="md"
              loading={isLoading}
              icon={<Play className="w-3.5 h-3.5 fill-current" />}
              onClick={onRunScan}
              className="w-full sm:w-auto font-semibold px-6 shadow-md"
            >
              <span>Run Quantum Audit</span>
              <kbd className="hidden sm:inline-block ml-1.5 px-1.5 py-0.5 text-[10px] font-mono bg-blue-700/60 text-blue-100 rounded border border-blue-400/30">
                ⌘↵
              </kbd>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
