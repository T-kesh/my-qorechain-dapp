"use client";

import React from "react";
import { BookOpen, ShieldCheck, Cpu, ExternalLink, Key, Hash } from "lucide-react";

export function PqcDocsView() {
  const standards = [
    {
      code: "FIPS 204",
      name: "ML-DSA (Module-Lattice Digital Signature)",
      basis: "CRYSTALS-Dilithium (Lattice-based)",
      useCase: "General-purpose digital signatures for transactions and contract authorization.",
      quantumDefense: "Replaces ECDSA (secp256k1) and Ed25519. Immune to Shor's algorithm.",
    },
    {
      code: "FIPS 203",
      name: "ML-KEM (Module-Lattice Key Encapsulation)",
      basis: "CRYSTALS-Kyber (Lattice-based)",
      useCase: "Key exchange and secure channel establishment.",
      quantumDefense: "Replaces Diffie-Hellman and RSA key exchanges.",
    },
    {
      code: "FIPS 205",
      name: "SLH-DSA (Stateless Hash-Based Digital Signature)",
      basis: "SPHINCS+ (Hash-based)",
      useCase: "High-security digital signatures relying purely on cryptographic hashes.",
      quantumDefense: "Zero lattice assumptions; security backed strictly by hash function collision resistance.",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="border-b border-charcoal-800 pb-5">
        <h2 className="text-2xl font-bold tracking-tight text-white">
          NIST Post-Quantum Cryptography Standards
        </h2>
        <p className="mt-1 text-xs sm:text-sm text-zinc-400 max-w-2xl">
          Technical specifications, migration frameworks, and cryptographic foundations for securing decentralized ledgers against quantum threats.
        </p>
      </div>

      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-5 rounded-xl border border-charcoal-800 bg-charcoal-900/90 space-y-3">
          <div className="flex items-center gap-2 text-qore-blue text-xs font-mono font-semibold">
            <Cpu className="w-4 h-4" />
            <span>Shor's Algorithm Threat Model</span>
          </div>
          <h3 className="text-base font-bold text-white">
            Discrete Logarithms & Elliptic Curves
          </h3>
          <p className="text-xs text-zinc-400 leading-relaxed">
            Shor&apos;s algorithm solves the discrete logarithm problem in polynomial time <code className="text-zinc-200 font-mono">O((log N)³)</code>. This completely breaks classical elliptic-curve signatures, including <strong className="text-zinc-200">secp256k1</strong> (used in Bitcoin and Ethereum) and <strong className="text-zinc-200">Ed25519</strong> (used in Solana and Cosmos), allowing quantum attackers to derive private keys directly from public keys.
          </p>
        </div>

        <div className="p-5 rounded-xl border border-charcoal-800 bg-charcoal-900/90 space-y-3">
          <div className="flex items-center gap-2 text-emerald-400 text-xs font-mono font-semibold">
            <Hash className="w-4 h-4" />
            <span>Grover&apos;s Algorithm Threat Model</span>
          </div>
          <h3 className="text-base font-bold text-white">
            Symmetric Cryptography & Hashing
          </h3>
          <p className="text-xs text-zinc-400 leading-relaxed">
            Grover&apos;s algorithm accelerates unstructured database searches by <code className="text-zinc-200 font-mono">O(√N)</code>. For 256-bit hashing functions like <strong className="text-zinc-200">Keccak-256</strong> or <strong className="text-zinc-200">SHA-256</strong>, the effective brute-force search space is reduced to 2¹²⁸ operations, which remains cryptographically secure against foreseeable quantum hardware.
          </p>
        </div>
      </div>

      {/* NIST Standards Table */}
      <div className="space-y-3">
        <h3 className="text-sm font-bold text-white font-mono uppercase tracking-wider">
          Official NIST Standards (August 2024 Release)
        </h3>

        <div className="grid grid-cols-1 gap-3">
          {standards.map((std) => (
            <div
              key={std.code}
              className="p-5 rounded-xl border border-charcoal-800 bg-charcoal-900/90 space-y-2 shadow-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-charcoal-800 text-qore-blue border border-charcoal-700">
                    {std.code}
                  </span>
                  <span className="text-sm font-bold text-white">{std.name}</span>
                </div>
                <span className="text-xs font-mono text-zinc-500">{std.basis}</span>
              </div>

              <p className="text-xs text-zinc-300 leading-relaxed">{std.useCase}</p>

              <div className="p-2.5 rounded bg-charcoal-950 font-mono text-[11px] text-emerald-400 border border-charcoal-850">
                <span>Defense: {std.quantumDefense}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Smart Contract Migration Strategy */}
      <div className="p-5 rounded-xl border border-charcoal-800 bg-charcoal-900/90 space-y-3">
        <h3 className="text-base font-bold text-white">
          Smart Contract Migration Patterns
        </h3>
        <ul className="text-xs text-zinc-400 space-y-2 list-disc list-inside leading-relaxed">
          <li>
            <strong className="text-zinc-200">Account Abstraction (ERC-4337):</strong> Decouple transaction authorization from the protocol-level elliptic curve so smart contract wallets can verify post-quantum signatures via custom modules.
          </li>
          <li>
            <strong className="text-zinc-200">Hybrid Classical + PQC Signatures:</strong> Require both an ECDSA signature and an ML-DSA-87 signature during the transition era for defense-in-depth.
          </li>
          <li>
            <strong className="text-zinc-200">Lattice-Based Zero-Knowledge Proofs:</strong> Migrate pairing precompile zk-SNARKs (e.g. Groth16 on BN254) to STARKs or lattice-based proof systems.
          </li>
        </ul>
      </div>
    </div>
  );
}
