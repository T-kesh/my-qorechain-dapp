"use client";

import React from "react";
import { ArrowLeft, Clock, FileText, CheckCircle2, AlertOctagon } from "lucide-react";
import { Button } from "../ui/Button";
import { Badge } from "../ui/Badge";

interface ReportHeaderProps {
  targetName: string;
  fileCount?: number;
  timestamp?: string;
  score: number;
  onBack: () => void;
}

export function ReportHeader({
  targetName,
  fileCount = 1,
  timestamp,
  score,
  onBack,
}: ReportHeaderProps) {
  const isHealthy = score >= 80;

  return (
    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-charcoal-800 pb-5">
      <div className="flex items-start sm:items-center gap-3">
        <Button
          variant="secondary"
          size="sm"
          icon={<ArrowLeft className="w-3.5 h-3.5" />}
          onClick={onBack}
          title="Back to input workspace"
        >
          Back
        </Button>

        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg sm:text-xl font-bold tracking-tight text-white font-mono truncate max-w-md">
              {targetName}
            </h2>
            <Badge
              variant={isHealthy ? "success" : score >= 50 ? "warning" : "danger"}
              size="sm"
              dot
            >
              {isHealthy ? "Audit Passed" : "Action Required"}
            </Badge>
          </div>

          <div className="flex flex-wrap items-center gap-3 mt-1 text-xs text-zinc-500 font-mono">
            <span className="flex items-center gap-1">
              <FileText className="w-3 h-3 text-zinc-600" />
              {fileCount} {fileCount === 1 ? "file" : "files"} scanned
            </span>
            <span>•</span>
            <span className="flex items-center gap-1">
              <Clock className="w-3 h-3 text-zinc-600" />
              {timestamp || "Just now"}
            </span>
            <span>•</span>
            <span>Shor-Resistance Engine v1.0</span>
          </div>
        </div>
      </div>
    </div>
  );
}
