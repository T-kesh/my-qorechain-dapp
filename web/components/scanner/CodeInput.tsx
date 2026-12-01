"use client";

import React from "react";
import { Language } from "../types";
import { Code2, RotateCcw, Trash2 } from "lucide-react";

interface CodeInputProps {
  language: Language;
  onLanguageChange: (lang: Language) => void;
  code: string;
  onCodeChange: (code: string) => void;
  onResetSample: () => void;
  onSubmitShortcut?: () => void;
}

export function CodeInput({
  language,
  onLanguageChange,
  code,
  onCodeChange,
  onResetSample,
  onSubmitShortcut,
}: CodeInputProps) {
  const lineCount = code ? code.split("\n").length : 0;
  const charCount = code.length;

  return (
    <div className="space-y-3">
      {/* Language Switcher Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-charcoal-900 p-2 rounded-lg border border-charcoal-800">
        <div className="flex items-center gap-1.5">
          <span className="text-xs font-medium text-zinc-400 px-2">Target Language:</span>
          <div className="inline-flex rounded-md p-1 bg-charcoal-950 border border-charcoal-800">
            <button
              type="button"
              onClick={() => onLanguageChange("solidity")}
              className={`px-3 py-1 text-xs font-mono rounded transition-all ${
                language === "solidity"
                  ? "bg-charcoal-800 text-white shadow-xs font-semibold"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              Solidity (.sol)
            </button>
            <button
              type="button"
              onClick={() => onLanguageChange("rust")}
              className={`px-3 py-1 text-xs font-mono rounded transition-all ${
                language === "rust"
                  ? "bg-charcoal-800 text-white shadow-xs font-semibold"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              Rust (.rs)
            </button>
            <button
              type="button"
              onClick={() => onLanguageChange("js")}
              className={`px-3 py-1 text-xs font-mono rounded transition-all ${
                language === "js"
                  ? "bg-charcoal-800 text-white shadow-xs font-semibold"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              TypeScript / JS
            </button>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onResetSample}
            className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-zinc-400 hover:text-zinc-200 hover:bg-charcoal-800 rounded transition"
            title="Load vulnerable test sample"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Load Sample</span>
          </button>
          <button
            type="button"
            onClick={() => onCodeChange("")}
            className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-zinc-400 hover:text-red-400 hover:bg-charcoal-800 rounded transition"
            title="Clear editor"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear</span>
          </button>
        </div>
      </div>

      {/* Editor Box */}
      <div className="relative rounded-lg border border-charcoal-800 bg-charcoal-900/90 overflow-hidden shadow-inner focus-within:border-qore-blue/60 focus-within:ring-1 focus-within:ring-qore-blue/40 transition">
        <textarea
          value={code}
          onChange={(e) => onCodeChange(e.target.value)}
          onKeyDown={(e) => {
            if ((e.metaKey || e.ctrlKey) && e.key === "Enter" && onSubmitShortcut) {
              e.preventDefault();
              onSubmitShortcut();
            }
          }}
          placeholder="Paste smart contract or application code here..."
          rows={14}
          spellCheck={false}
          className="w-full font-mono text-xs sm:text-sm p-4 bg-transparent text-zinc-200 placeholder:text-zinc-600 focus:outline-none resize-y leading-relaxed"
        />

        {/* Editor Status Bar */}
        <div className="px-4 py-2 border-t border-charcoal-800/80 bg-charcoal-950/60 flex items-center justify-between text-[11px] font-mono text-zinc-500">
          <div className="flex items-center gap-3">
            <span>
              {lineCount} {lineCount === 1 ? "line" : "lines"}
            </span>
            <span>•</span>
            <span>{charCount} characters</span>
          </div>
          <div className="text-zinc-600 flex items-center gap-1.5">
            <Code2 className="w-3.5 h-3.5" />
            <span>Syntax: {language.toUpperCase()}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
