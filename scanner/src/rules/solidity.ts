import type { Rule } from "../types.js";

const SIGNATURE_FIX =
  "Move to a post-quantum signature scheme (e.g. ML-DSA-87, FIPS 204) or a hybrid classical+PQC scheme.";
const PAIRING_FIX =
  "Pairing-based schemes are broken by Shor's algorithm; plan a migration to hash-based or lattice-based alternatives.";

export const solidityRules: Rule[] = [
  {
    id: "SOL-001",
    language: "solidity",
    title: "Usage of ecrecover builtin",
    severity: "high",
    pattern: /\becrecover\s*\(/g,
    why: "Solidity's built-in ecrecover relies on secp256k1 elliptic curve signatures, which are vulnerable to key recovery using Shor's algorithm on a quantum computer.",
    fix: SIGNATURE_FIX,
  },
  {
    id: "SOL-002",
    language: "solidity",
    title: "OpenZeppelin ECDSA library usage",
    severity: "high",
    pattern: /(?:import\s+[^;]*\bECDSA\b[^;]*;|\bECDSA\s*\.\s*(?:recover|tryRecover)\s*\()/g,
    why: "OpenZeppelin ECDSA functions implement classical secp256k1 elliptic curve signatures that can be broken by quantum algorithms (Shor's algorithm).",
    fix: SIGNATURE_FIX,
  },
  {
    id: "SOL-003",
    language: "solidity",
    title: "EIP-2612 permit or EIP-712 typed signature verification",
    severity: "medium",
    pattern: /(?:\bpermit\s*\(|\bDOMAIN_SEPARATOR\b|\b_?hashTypedData(?:V4)?\s*\(|\b_?domainSeparator(?:V4)?\s*\(|\bEIP712\b)/g,
    why: "EIP-2612 permit and EIP-712 typed-data signatures rely on ECDSA for off-chain message signing and meta-transactions, which are susceptible to quantum attacks.",
    fix: SIGNATURE_FIX,
  },
  {
    id: "SOL-004",
    language: "solidity",
    title: "BN254 pairing precompile or Groth16 verifier usage",
    severity: "high",
    pattern: /(?:\b(?:ecAdd|ecMul|ecPairing|Groth16|Pairing)\b|address\(\s*(?:0x0?[678]|[678])\s*\)|\bstaticcall\s*\([^)]*?\b(?:0x0?[678]|[678])\b)/g,
    why: "BN254 (alt_bn128) curve operations and pairing-based zk-SNARK verifiers (such as Groth16) depend on discrete logarithm problems on elliptic curves that Shor's algorithm can solve in polynomial time.",
    fix: PAIRING_FIX,
  },
  {
    id: "SOL-005",
    language: "solidity",
    title: "ERC-1271 isValidSignature contract signature check",
    severity: "low",
    pattern: /\bisValidSignature\s*\(/g,
    why: "ERC-1271 contract signatures delegate validation to external smart contract wallets, which frequently authenticate callers using classical ECDSA signatures.",
    fix: SIGNATURE_FIX,
  },
  {
    id: "SOL-006",
    language: "solidity",
    title: "Use of keccak256 hash function",
    severity: "info",
    pattern: /\bkeccak256\s*\(/g,
    why: "Keccak-256 is a cryptographic hash function. Hashing is not broken by quantum computers; Grover's algorithm provides a quadratic speedup that only halves security margins (down to 128 bits), which remains practically secure.",
    fix: "No immediate migration required. For heightened long-term security margins against quantum preimage attacks, consider 384-bit or 512-bit hash functions.",
  },
];
