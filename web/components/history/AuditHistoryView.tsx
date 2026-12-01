"use client";

import React from "react";
import { AuditRecord } from "../types";
import { Badge } from "../ui/Badge";
import { Button } from "../ui/Button";
import { History, ArrowRight, Trash2, FileText, Code } from "lucide-react";
import { GithubIcon } from "../ui/Icons";

interface AuditHistoryViewProps {
  records: AuditRecord[];
  onSelectRecord: (record: AuditRecord) => void;
  onClearHistory: () => void;
}

export function AuditHistoryView({
  records,
  onSelectRecord,
  onClearHistory,
}: AuditHistoryViewProps) {
  const getTypeIcon = (type: AuditRecord["targetType"]) => {
    switch (type) {
      case "paste":
        return <Code className="w-3.5 h-3.5 text-zinc-400" />;
      case "upload":
        return <FileText className="w-3.5 h-3.5 text-zinc-400" />;
      case "github":
        return <GithubIcon className="w-3.5 h-3.5 text-zinc-400" />;
    }
  };

  const getScoreBadge = (score: number) => {
    if (score >= 80) return <Badge variant="success">{score} / 100</Badge>;
    if (score >= 50) return <Badge variant="warning">{score} / 100</Badge>;
    return <Badge variant="danger">{score} / 100</Badge>;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between border-b border-charcoal-800 pb-5">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-white">
            Audit History
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-zinc-400">
            Session history of security audits performed during this browser session.
          </p>
        </div>

        {records.length > 0 && (
          <Button
            variant="ghost"
            size="sm"
            icon={<Trash2 className="w-3.5 h-3.5 text-red-400" />}
            onClick={onClearHistory}
            className="text-zinc-400 hover:text-red-400"
          >
            Clear History
          </Button>
        )}
      </div>

      {records.length === 0 ? (
        <div className="rounded-xl border border-charcoal-800 bg-charcoal-900/60 p-12 text-center space-y-3">
          <div className="w-12 h-12 rounded-lg bg-charcoal-800 flex items-center justify-center text-zinc-500 mx-auto">
            <History className="w-6 h-6" />
          </div>
          <h3 className="text-sm font-semibold text-zinc-200">
            No Audits Recorded Yet
          </h3>
          <p className="text-xs text-zinc-500 max-w-sm mx-auto">
            Audits performed via Paste, File Upload, or GitHub Repository scanning will be cataloged here for immediate review.
          </p>
        </div>
      ) : (
        <div className="rounded-xl border border-charcoal-800 bg-charcoal-900 overflow-hidden shadow-sm">
          <div className="divide-y divide-charcoal-800">
            {records.map((rec) => (
              <div
                key={rec.id}
                className="p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-charcoal-850/50 transition cursor-pointer"
                onClick={() => onSelectRecord(rec)}
              >
                <div className="flex items-start sm:items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-charcoal-800 border border-charcoal-750 flex items-center justify-center flex-shrink-0 mt-0.5 sm:mt-0">
                    {getTypeIcon(rec.targetType)}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-sm font-semibold text-zinc-200 truncate max-w-xs sm:max-w-md">
                        {rec.targetName}
                      </span>
                      {getScoreBadge(rec.score)}
                    </div>
                    <div className="flex items-center gap-2.5 mt-1 text-xs font-mono text-zinc-500">
                      <span>{rec.timestamp}</span>
                      <span>•</span>
                      <span>
                        {rec.fileCount} {rec.fileCount === 1 ? "file" : "files"}
                      </span>
                      <span>•</span>
                      <span className="text-zinc-400">
                        {rec.result.findings.filter((f) => f.severity !== "info").length} issues
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3 self-end sm:self-center">
                  <Button
                    variant="secondary"
                    size="sm"
                    iconRight={<ArrowRight className="w-3.5 h-3.5" />}
                  >
                    View Report
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
