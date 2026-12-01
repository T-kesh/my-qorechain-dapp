"use client";

import React, { useState } from "react";
import { Copy, Check, FileCode } from "lucide-react";

interface CodeSnippetProps {
  snippet: string;
  line: number;
  file: string;
}

export function CodeSnippet({ snippet, line, file }: CodeSnippetProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(snippet);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="rounded-lg border border-charcoal-800 bg-charcoal-950 overflow-hidden shadow-sm">
      {/* Code Header Bar */}
      <div className="px-3.5 py-2 bg-charcoal-900 border-b border-charcoal-800 flex items-center justify-between text-xs font-mono text-zinc-400">
        <div className="flex items-center gap-2 truncate max-w-sm">
          <FileCode className="w-3.5 h-3.5 text-zinc-500 flex-shrink-0" />
          <span className="text-zinc-300 truncate">{file}</span>
          <span className="text-zinc-600">:</span>
          <span className="text-qore-blue">L{line}</span>
        </div>

        <button
          type="button"
          onClick={handleCopy}
          className="flex items-center gap-1 px-2 py-0.5 rounded text-[11px] text-zinc-400 hover:text-zinc-200 hover:bg-charcoal-800 transition"
          title="Copy code snippet"
        >
          {copied ? (
            <>
              <Check className="w-3 h-3 text-emerald-400" />
              <span className="text-emerald-400">Copied</span>
            </>
          ) : (
            <>
              <Copy className="w-3 h-3" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>

      {/* Code Content with Line Numbering */}
      <div className="p-3 font-mono text-xs overflow-x-auto flex items-start gap-3">
        <div className="select-none text-zinc-600 text-right pr-2 border-r border-charcoal-800/80">
          <span>{line}</span>
        </div>
        <div className="flex-1 text-zinc-200 whitespace-pre">
          <code>{snippet}</code>
        </div>
      </div>
    </div>
  );
}
