import type { Rule } from "../types.js";

const SIGNATURE_FIX =
  "Move to a post-quantum signature scheme (e.g. ML-DSA-87, FIPS 204) or a hybrid classical+PQC scheme.";
const PAIRING_FIX =
  "Pairing-based schemes are broken by Shor's algorithm; plan a migration to hash-based or lattice-based alternatives.";

export const rustRules: Rule[] = [
  {
    id: "RS-001",
    language: "rust",
    title: "CosmWasm secp256k1 verification or public key recovery",
    severity: "high",
    pattern: /\b(?:secp256k1_verify|secp256k1_recover_pubkey)\b/g,
    why: "CosmWasm secp256k1 verification and recovery rely on classical elliptic curve cryptography, which can be broken by Shor's algorithm on a quantum computer.",
    fix: SIGNATURE_FIX,
  },
  {
    id: "RS-002",
    language: "rust",
    title: "Ed25519 verification or Solana signature verification program",
    severity: "high",
    pattern: /\b(?:ed25519_verify|ed25519_batch_verify|ed25519_program|secp256k1_program)\b/g,
    why: "Ed25519 and secp256k1 signature verification rely on discrete logarithms over elliptic curves, which are vulnerable to key recovery using Shor's algorithm.",
    fix: SIGNATURE_FIX,
  },
  {
    id: "RS-003",
    language: "rust",
    title: "Use of classical elliptic curve cryptography crates",
    severity: "high",
    pattern:
      /(?:\b(?:use|extern\s+crate)\s+[^;]*\b(?:ed25519_dalek|k256|secp256k1|p256)\b|\b(?:ed25519_dalek|k256|secp256k1|p256)::)/g,
    why: "Crates such as ed25519_dalek, k256, secp256k1, and p256 implement elliptic curve digital signatures vulnerable to quantum key factorization via Shor's algorithm.",
    fix: SIGNATURE_FIX,
  },
  {
    id: "RS-004",
    language: "rust",
    title: "Pairing-based cryptography usage",
    severity: "high",
    pattern: /\b(?:bls12_381(?:_[a-zA-Z0-9_]+)?|ark_bn254|ark_bls12_381|alt_bn128)\b/g,
    why: "Pairing-friendly elliptic curves such as BLS12-381, BN254, and alt_bn128 are vulnerable to polynomial-time discrete logarithm computation on quantum computers using Shor's algorithm.",
    fix: PAIRING_FIX,
  },
  {
    id: "RS-005",
    language: "rust",
    title: "Anchor Signer<'info> account authorization",
    severity: "info",
    pattern: /\bSigner\s*<\s*'\s*info\s*>/g,
    why: "Anchor's Signer<'info> validates transaction signatures using Solana's native Ed25519 keypairs, which will require migration when the underlying blockchain introduces post-quantum signature schemes.",
    fix: "Informational finding. Monitor Solana and Anchor ecosystem developments for post-quantum account signature support.",
  },
  {
    id: "RS-006",
    language: "rust",
    title: "Cryptographic hash function usage (sha2, keccak, sha3)",
    severity: "info",
    pattern: /\b(?:sha2|sha3|keccak|keccak256)\b/g,
    why: "Cryptographic hash functions (SHA-2, SHA-3, Keccak) remain secure against quantum attacks; Grover's algorithm only reduces bit security by half (e.g. 256 bits to 128 bits), which provides adequate security margins.",
    fix: "No immediate migration required. For heightened long-term quantum security margins, consider hash functions with 384-bit or 512-bit outputs.",
  },
];
