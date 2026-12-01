"use client";

import React, { useState, useEffect } from "react";
import {
  ActiveNav,
  ScanTab,
  Language,
  ScanResult,
  AuditRecord,
} from "../components/types";
import { Sidebar } from "../components/layout/Sidebar";
import { Topbar } from "../components/layout/Topbar";
import { ScanWorkspace } from "../components/scanner/ScanWorkspace";
import { AuditReport } from "../components/report/AuditReport";
import { RulesCatalog } from "../components/rules/RulesCatalog";
import { AuditHistoryView } from "../components/history/AuditHistoryView";
import { PqcDocsView } from "../components/docs/PqcDocsView";
import { SettingsView } from "../components/settings/SettingsView";

const SAMPLE_VULNERABLE_SOLIDITY = `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";

contract VulnerableVault {
    using ECDSA for bytes32;

    address public owner;
    bytes32 public constant DOMAIN_SEPARATOR = keccak256("EIP712Domain(string name,string version)");

    function recoverSigner(bytes32 hash, uint8 v, bytes32 r, bytes32 s) public pure returns (address) {
        // Vulnerable to Shor's algorithm on secp256k1
        return ecrecover(hash, v, r, s);
    }

    function permit(address spender, uint256 amount, uint8 v, bytes32 r, bytes32 s) external {
        // EIP-2612 permit authorization
        bytes32 digest = keccak256(abi.encodePacked(spender, amount));
        address signer = ECDSA.recover(digest, v, r, s);
        require(signer == owner, "Invalid permit");
    }
}`;

const SAMPLE_VULNERABLE_RUST = `use cosmwasm_std::{DepsMut, Env, MessageInfo, Response, StdResult};
use ed25519_dalek::{PublicKey, Signature, Verifier};

pub fn verify_signature(deps: DepsMut, message: &[u8], signature: &[u8], pubkey: &[u8]) -> StdResult<Response> {
    // CosmWasm secp256k1 verification vulnerable to Shor's algorithm
    deps.api.secp256k1_verify(message, signature, pubkey)?;

    // Ed25519 signature verification
    deps.api.ed25519_verify(message, signature, pubkey)?;

    Ok(Response::new())
}`;

const SAMPLE_VULNERABLE_JS = `import { verifyMessage, recoverAddress } from "ethers";
import * as secp256k1 from "@noble/secp256k1";
import { privateKeyToAccount } from "viem/accounts";

export function authenticateUser(message: string, signature: string) {
    const recovered = verifyMessage(message, signature);
    const account = privateKeyToAccount("0x4c0883a69102937d6231471b5dbb6204fe5129617082792ae468d01a3f360873");
    return { recovered, account };
}`;

export default function Home() {
  const [activeNav, setActiveNav] = useState<ActiveNav>("workspace");
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  // Scanner Input State
  const [activeTab, setActiveTab] = useState<ScanTab>("paste");
  const [language, setLanguage] = useState<Language>("solidity");
  const [code, setCode] = useState<string>(SAMPLE_VULNERABLE_SOLIDITY);
  const [uploadedFiles, setUploadedFiles] = useState<
    { path: string; content: string; size?: number }[]
  >([]);
  const [githubUrl, setGithubUrl] = useState<string>("");

  // Scan Execution State
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [currentResult, setCurrentResult] = useState<ScanResult | null>(null);
  const [currentTargetName, setCurrentTargetName] = useState<string>("");

  // Audit History State (persisted in localStorage)
  const [auditRecords, setAuditRecords] = useState<AuditRecord[]>([]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("qorescan_audit_history");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) setAuditRecords(parsed);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(
        "qorescan_audit_history",
        JSON.stringify(auditRecords.slice(0, 25))
      );
    } catch {
      // ignore storage errors
    }
  }, [auditRecords]);

  // Switch sample code when language changes
  const handleLanguageChange = (newLang: Language) => {
    setLanguage(newLang);
    if (newLang === "solidity") setCode(SAMPLE_VULNERABLE_SOLIDITY);
    else if (newLang === "rust") setCode(SAMPLE_VULNERABLE_RUST);
    else if (newLang === "js") setCode(SAMPLE_VULNERABLE_JS);
  };

  const handleResetSample = () => {
    if (language === "solidity") setCode(SAMPLE_VULNERABLE_SOLIDITY);
    else if (language === "rust") setCode(SAMPLE_VULNERABLE_RUST);
    else if (language === "js") setCode(SAMPLE_VULNERABLE_JS);
  };

  const handleRunScan = async () => {
    setIsLoading(true);
    setErrorMessage(null);

    try {
      if (activeTab === "paste") {
        if (!code.trim()) {
          setErrorMessage("Please paste or write some code to scan.");
          setIsLoading(false);
          return;
        }

        const extMap: Record<Language, string> = {
          solidity: "input.sol",
          rust: "input.rs",
          js: "input.ts",
        };

        const targetFileName = extMap[language];
        const payload = {
          files: [
            {
              path: targetFileName,
              content: code,
            },
          ],
        };

        const res = await fetch("/api/scan", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "Failed to execute scan.");
        }

        setCurrentResult(data);
        setCurrentTargetName(targetFileName);

        // Add to history
        const newRecord: AuditRecord = {
          id: `audit-${Date.now()}`,
          timestamp: new Date().toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          }),
          targetName: targetFileName,
          targetType: "paste",
          fileCount: 1,
          score: data.score,
          counts: data.counts,
          result: data,
        };
        setAuditRecords((prev) => [newRecord, ...prev]);
      } else if (activeTab === "upload") {
        if (uploadedFiles.length === 0) {
          setErrorMessage("Please upload at least one supported contract or source file.");
          setIsLoading(false);
          return;
        }

        const res = await fetch("/api/scan", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            files: uploadedFiles.map((f) => ({ path: f.path, content: f.content })),
          }),
        });

        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "Failed to execute scan on uploaded files.");
        }

        const targetName =
          uploadedFiles.length === 1
            ? uploadedFiles[0].path
            : `${uploadedFiles.length} Uploaded Files`;

        setCurrentResult(data);
        setCurrentTargetName(targetName);

        const newRecord: AuditRecord = {
          id: `audit-${Date.now()}`,
          timestamp: new Date().toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          }),
          targetName,
          targetType: "upload",
          fileCount: uploadedFiles.length,
          score: data.score,
          counts: data.counts,
          result: data,
        };
        setAuditRecords((prev) => [newRecord, ...prev]);
      } else if (activeTab === "github") {
        if (!githubUrl.trim()) {
          setErrorMessage("Please provide a valid public GitHub repository URL.");
          setIsLoading(false);
          return;
        }

        const res = await fetch("/api/repo", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ url: githubUrl.trim() }),
        });

        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "Failed to scan GitHub repository.");
        }

        const repoName = data.repo || githubUrl.replace(/^https?:\/\/github\.com\//, "");
        setCurrentResult(data);
        setCurrentTargetName(repoName);

        const newRecord: AuditRecord = {
          id: `audit-${Date.now()}`,
          timestamp: new Date().toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          }),
          targetName: repoName,
          targetType: "github",
          fileCount: data.fileCount || 1,
          score: data.score,
          counts: data.counts,
          result: data,
        };
        setAuditRecords((prev) => [newRecord, ...prev]);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "An unexpected error occurred.";
      setErrorMessage(msg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleExportJson = () => {
    if (!currentResult) return;
    const blob = new Blob([JSON.stringify(currentResult, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `qorescan-audit-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSelectHistoryRecord = (record: AuditRecord) => {
    setCurrentResult(record.result);
    setCurrentTargetName(record.targetName);
    setActiveNav("workspace");
  };

  const handleNewScan = () => {
    setCurrentResult(null);
    setErrorMessage(null);
    setActiveNav("workspace");
  };

  return (
    <div className="min-h-screen flex bg-charcoal-950 text-zinc-100 font-sans selection:bg-qore-blue/30 selection:text-white">
      {/* Elegant Sidebar */}
      <Sidebar
        activeNav={activeNav}
        onSelectNav={(nav) => {
          setActiveNav(nav);
          if (nav === "workspace" && !currentResult) {
            setErrorMessage(null);
          }
        }}
        auditCount={auditRecords.length}
        isOpenMobile={isMobileSidebarOpen}
        onCloseMobile={() => setIsMobileSidebarOpen(false)}
      />

      {/* Main Workspace Frame */}
      <div className="flex-1 flex flex-col lg:pl-64 min-w-0">
        {/* Top Navigation */}
        <Topbar
          activeNav={activeNav}
          hasActiveReport={!!currentResult && activeNav === "workspace"}
          onOpenMobileSidebar={() => setIsMobileSidebarOpen(true)}
          onNewScan={handleNewScan}
          onExportJson={handleExportJson}
          currentReport={currentResult}
          targetName={currentTargetName}
        />

        {/* Content Body */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto">
          {activeNav === "workspace" && (
            <>
              {currentResult ? (
                <AuditReport
                  result={currentResult}
                  targetName={currentTargetName}
                  onBack={handleNewScan}
                />
              ) : (
                <ScanWorkspace
                  activeTab={activeTab}
                  onTabChange={setActiveTab}
                  language={language}
                  onLanguageChange={handleLanguageChange}
                  code={code}
                  onCodeChange={setCode}
                  onResetSample={handleResetSample}
                  uploadedFiles={uploadedFiles}
                  onAddFiles={(files) =>
                    setUploadedFiles((prev) => [...prev, ...files])
                  }
                  onRemoveFile={(idx) =>
                    setUploadedFiles((prev) => prev.filter((_, i) => i !== idx))
                  }
                  onClearFiles={() => setUploadedFiles([])}
                  githubUrl={githubUrl}
                  onGithubUrlChange={setGithubUrl}
                  isLoading={isLoading}
                  onRunScan={handleRunScan}
                  errorMessage={errorMessage}
                />
              )}
            </>
          )}

          {activeNav === "history" && (
            <AuditHistoryView
              records={auditRecords}
              onSelectRecord={handleSelectHistoryRecord}
              onClearHistory={() => setAuditRecords([])}
            />
          )}

          {activeNav === "rules" && <RulesCatalog />}

          {activeNav === "docs" && <PqcDocsView />}

          {activeNav === "settings" && <SettingsView />}
        </main>
      </div>
    </div>
  );
}
