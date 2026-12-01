"use client";

import React, { useRef, useState } from "react";
import { UploadCloud, FileCode2, X, AlertCircle } from "lucide-react";
import { Button } from "../ui/Button";

interface FileItem {
  path: string;
  content: string;
  size?: number;
}

interface FileUploaderProps {
  files: FileItem[];
  onAddFiles: (newFiles: FileItem[]) => void;
  onRemoveFile: (index: number) => void;
  onClearFiles: () => void;
}

export function FileUploader({
  files,
  onAddFiles,
  onRemoveFile,
  onClearFiles,
}: FileUploaderProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [skippedNotice, setSkippedNotice] = useState<string | null>(null);
  const validExtensions = [".sol", ".rs", ".ts", ".tsx", ".js", ".jsx", ".mjs"];

  const handleFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;

    const promises: Promise<FileItem>[] = [];
    const skipped: string[] = [];

    Array.from(fileList).forEach((file) => {
      const extIndex = file.name.lastIndexOf(".");
      const ext = extIndex !== -1 ? file.name.slice(extIndex).toLowerCase() : "";
      if (!validExtensions.includes(ext)) {
        skipped.push(file.name);
        return;
      }

      promises.push(
        new Promise((resolve) => {
          const reader = new FileReader();
          reader.onload = () => {
            resolve({
              path: file.name,
              content: reader.result as string,
              size: file.size,
            });
          };
          reader.readAsText(file);
        })
      );
    });

    setSkippedNotice(
      skipped.length > 0
        ? `Skipped ${skipped.length} unsupported ${skipped.length === 1 ? "file" : "files"} (${skipped.slice(0, 3).join(", ")}${skipped.length > 3 ? ", ..." : ""}).`
        : null
    );

    Promise.all(promises).then((loaded) => {
      if (loaded.length > 0) onAddFiles(loaded);
    });
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    handleFiles(e.dataTransfer.files);
  };

  const formatFileSize = (bytes?: number) => {
    if (!bytes) return "";
    if (bytes < 1024) return `${bytes} B`;
    return `${(bytes / 1024).toFixed(1)} KB`;
  };

  return (
    <div className="space-y-4">
      {/* Drag & Drop Target */}
      <div
        onDragOver={handleDragOver}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        className="group border border-dashed border-charcoal-700 hover:border-qore-blue/60 bg-charcoal-900/60 hover:bg-charcoal-850/60 rounded-xl p-8 sm:p-10 text-center transition cursor-pointer flex flex-col items-center justify-center relative"
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept=".sol,.rs,.ts,.tsx,.js,.jsx,.mjs"
          onChange={(e) => handleFiles(e.target.files)}
          className="hidden"
        />

        <div className="w-12 h-12 rounded-lg bg-charcoal-800 border border-charcoal-700 flex items-center justify-center text-zinc-400 group-hover:text-qore-blue group-hover:border-qore-blue/30 transition mb-3">
          <UploadCloud className="w-6 h-6" />
        </div>

        <h4 className="text-sm font-medium text-zinc-200">
          Drop smart contracts or source files to analyze
        </h4>
        <p className="text-xs text-zinc-500 mt-1 max-w-sm">
          Drag and drop files here, or click to browse.
        </p>

        {/* Formats Pill List */}
        <div className="flex flex-wrap items-center justify-center gap-1.5 mt-4">
          {validExtensions.map((ext) => (
            <span
              key={ext}
              className="px-2 py-0.5 rounded text-[10px] font-mono bg-charcoal-800 text-zinc-400 border border-charcoal-750"
            >
              {ext}
            </span>
          ))}
        </div>
      </div>

      {/* Skipped files feedback */}
      {skippedNotice && (
        <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/25 text-amber-300 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0 text-amber-400" />
          <span>{skippedNotice}</span>
        </div>
      )}

      {/* Selected Files Staging List */}
      {files.length > 0 && (
        <div className="rounded-lg border border-charcoal-800 bg-charcoal-900 overflow-hidden">
          <div className="px-4 py-2.5 bg-charcoal-850/80 border-b border-charcoal-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-zinc-300">
                Staged Files ({files.length})
              </span>
              <span className="text-[11px] font-mono text-zinc-500">
                • {formatFileSize(files.reduce((acc, f) => acc + (f.size || 0), 0))}
              </span>
            </div>
            <button
              type="button"
              onClick={onClearFiles}
              className="text-[11px] font-mono text-zinc-400 hover:text-red-400 transition"
            >
              Clear All
            </button>
          </div>

          <ul className="divide-y divide-charcoal-800/80 max-h-56 overflow-y-auto">
            {files.map((file, idx) => (
              <li
                key={idx}
                className="px-4 py-2.5 flex items-center justify-between hover:bg-charcoal-850/40 transition text-xs font-mono"
              >
                <div className="flex items-center gap-2.5 truncate max-w-md">
                  <FileCode2 className="w-4 h-4 text-qore-blue flex-shrink-0" />
                  <span className="text-zinc-200 truncate">{file.path}</span>
                  {file.size && (
                    <span className="text-[10px] text-zinc-500">
                      ({formatFileSize(file.size)})
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onRemoveFile(idx);
                  }}
                  className="p-1 rounded text-zinc-500 hover:text-red-400 hover:bg-charcoal-800 transition"
                  title="Remove file"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
