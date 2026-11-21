import type { Rule } from "../types.js";

const SIGNATURE_FIX =
  "Move to a post-quantum signature scheme (e.g. ML-DSA-87, FIPS 204) or a hybrid classical+PQC scheme.";

export const jsRules: Rule[] = [
  {
    id: "JS-001",
    language: "js",
    title: "Classical signature verification or address recovery",
    severity: "high",
    pattern:
      /(?:\b(?:verifyMessage|verifyTypedData|recoverAddress|recoverMessageAddress)\s*\(|\becrecover\b)/g,
    why: "Functions like verifyMessage, verifyTypedData, recoverAddress, and ecrecover verify ECDSA signatures on the secp256k1 curve, which are breakable by Shor's algorithm.",
    fix: SIGNATURE_FIX,
  },
  {
    id: "JS-002",
    language: "js",
    title: "Import of classical cryptography or signing libraries",
    severity: "high",
    pattern:
      /(?:import\s+[^;]*?["'](?:@noble\/(?:secp256k1|ed25519)|secp256k1|elliptic|tweetnacl)["']|require\s*\(\s*["'](?:@noble\/(?:secp256k1|ed25519)|secp256k1|elliptic|tweetnacl)["']\s*\)|import\s+[^;]*\bKeypair\b[^;]*from\s*["']@solana\/web3\.js["']|require\s*\(\s*["']@solana\/web3\.js["']\s*\)\.Keypair)/g,
    why: "These libraries provide classical ECDSA or Ed25519 cryptographic primitives that are vulnerable to quantum private key derivation using Shor's algorithm.",
    fix: SIGNATURE_FIX,
  },
  {
    id: "JS-003",
    language: "js",
    title: "Raw private key handling and wallet instantiation",
    severity: "medium",
    pattern:
      /(?:\bnew\s+Wallet\s*\(|\bprivateKeyToAccount\s*\(|\bKeypair\.fromSecretKey\s*\()/g,
    why: "Instantiating wallets or accounts directly from raw classical private keys binds application security to secp256k1 or Ed25519 curves vulnerable to Shor's algorithm.",
    fix: SIGNATURE_FIX,
  },
  {
    id: "JS-004",
    language: "js",
    title: "Client wallet signing request",
    severity: "low",
    pattern:
      /(?:\bpersonal_sign\b|\beth_signTypedData(?:_v\d+)?\b|\bsignMessage\s*\()/g,
    why: "Wallet signing requests ask client wallets for ECDSA/secp256k1 signatures, which cannot withstand quantum key recovery attacks.",
    fix: SIGNATURE_FIX,
  },
  {
    id: "JS-005",
    language: "js",
    title: "Cryptographic hash function usage (sha256, keccak256)",
    severity: "info",
    pattern:
      /(?:\bcreateHash\s*\(\s*["']sha256["']\s*\)|\bkeccak256\s*\()/g,
    why: "Cryptographic hash functions such as SHA-256 and Keccak-256 are not broken by quantum computers; Grover's algorithm only halves their security margins (down to 128 bits), remaining secure in practice.",
    fix: "No immediate migration required. For heightened long-term quantum security margins, consider hash functions with 384-bit or 512-bit outputs.",
  },
];
