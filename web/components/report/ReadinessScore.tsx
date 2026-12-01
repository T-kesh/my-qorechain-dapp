"use client";

import React from "react";
import { ShieldAlert, ShieldCheck, AlertTriangle } from "lucide-react";

interface ReadinessScoreProps {
  score: number;
  totalFindings: number;
}

export function ReadinessScore({ score, totalFindings }: ReadinessScoreProps) {
  const getScoreData = (val: number) => {
    if (val >= 80) {
      return {
        label: "Quantum Resilient",
        statusText: "Strong Post-Quantum Posture",
        colorText: "text-emerald-400",
        colorBg: "bg-emerald-500/10",
        colorBorder: "border-emerald-500/25",
        barColor: "bg-emerald-500",
        icon: ShieldCheck,
        description:
          "The analyzed codebase contains minimal or zero classical discrete-logarithm or pairing-based cryptographic signatures. Digital assets and authorizations demonstrate high quantum resistance.",
      };
    }
    if (val >= 50) {
      return {
        label: "Moderate Quantum Risk",
        statusText: "Signatures Susceptible to Shor's Algorithm",
        colorText: "text-amber-400",
        colorBg: "bg-amber-500/10",
        colorBorder: "border-amber-500/25",
        barColor: "bg-amber-500",
        icon: AlertTriangle,
        description:
          "Classical signature verification (ECDSA/permit) was identified. While operating normally on classical computers today, these authorizations will be breakable by quantum computers running Shor's algorithm.",
      };
    }
    return {
      label: "Critical Quantum Vulnerability",
      statusText: "Immediate PQC Migration Recommended",
      colorText: "text-red-400",
      colorBg: "bg-red-500/10",
      colorBorder: "border-red-500/25",
      barColor: "bg-red-500",
      icon: ShieldAlert,
      description:
        "Extensive reliance on classical elliptic-curve signatures (ecrecover, secp256k1, Ed25519) or BN254/BLS pairing precompiles detected. Private keys and transaction validity can be forged in a post-quantum environment.",
    };
  };

  const meta = getScoreData(score);
  const Icon = meta.icon;

  return (
    <div className="rounded-xl border border-charcoal-800 bg-charcoal-900/90 p-5 sm:p-6 shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        {/* Left Score Display */}
        <div className="flex items-center gap-5">
          {/* Numerical Score Box */}
          <div
            className={`w-24 h-24 sm:w-28 sm:h-28 rounded-xl flex flex-col items-center justify-center border ${meta.colorBg} ${meta.colorBorder} flex-shrink-0`}
          >
            <span
              className={`text-3xl sm:text-4xl font-extrabold tracking-tight font-mono ${meta.colorText}`}
            >
              {score}
            </span>
            <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-500 mt-0.5">
              out of 100
            </span>
          </div>

          <div>
            <div className="flex items-center gap-2">
              <Icon className={`w-4 h-4 ${meta.colorText}`} />
              <span className={`text-xs font-semibold uppercase tracking-wider ${meta.colorText}`}>
                {meta.label}
              </span>
            </div>
            <h3 className="text-lg sm:text-xl font-bold tracking-tight text-white mt-0.5">
              {meta.statusText}
            </h3>
            <p className="text-xs text-zinc-400 mt-1 max-w-xl leading-relaxed">
              {meta.description}
            </p>
          </div>
        </div>

        {/* Progress Bar & Summary Stats */}
        <div className="sm:w-56 flex-shrink-0 space-y-2 border-t sm:border-t-0 sm:border-l border-charcoal-800 pt-3 sm:pt-0 sm:pl-6">
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="text-zinc-500">Readiness Score</span>
            <span className={`font-semibold ${meta.colorText}`}>{score}%</span>
          </div>

          <div className="w-full h-2 rounded-full bg-charcoal-800 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${meta.barColor}`}
              style={{ width: `${Math.max(5, score)}%` }}
            />
          </div>

          <div className="flex items-center justify-between text-[11px] font-mono text-zinc-500 pt-1">
            <span>Actionable Issues:</span>
            <span className="text-zinc-300 font-medium">{totalFindings}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
