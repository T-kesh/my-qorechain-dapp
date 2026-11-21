import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { scan, stripComments, shouldIgnorePath, getLanguageForPath } from "../src/engine.js";
import { calculateScore, countSeverities, SEVERITY_WEIGHTS } from "../src/scoring.js";
import { solidityRules } from "../src/rules/solidity.js";
import { rustRules } from "../src/rules/rust.js";
import { jsRules } from "../src/rules/js.js";
import type { Finding } from "../src/types.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const fixturesDir = resolve(__dirname, "fixtures");

const vulnerableSol = readFileSync(resolve(fixturesDir, "vulnerable.sol"), "utf-8");
const cleanSol = readFileSync(resolve(fixturesDir, "clean.sol"), "utf-8");
const commentOnlySol = readFileSync(resolve(fixturesDir, "comment-only.sol"), "utf-8");

const vulnerableRs = readFileSync(resolve(fixturesDir, "vulnerable.rs"), "utf-8");
const cleanRs = readFileSync(resolve(fixturesDir, "clean.rs"), "utf-8");
const commentsRs = readFileSync(resolve(fixturesDir, "comments.rs"), "utf-8");

const vulnerableTs = readFileSync(resolve(fixturesDir, "vulnerable.ts"), "utf-8");
const cleanTs = readFileSync(resolve(fixturesDir, "clean.ts"), "utf-8");
const commentsTs = readFileSync(resolve(fixturesDir, "comments.ts"), "utf-8");

const EXPECTED_SIGNATURE_FIX =
  "Move to a post-quantum signature scheme (e.g. ML-DSA-87, FIPS 204) or a hybrid classical+PQC scheme.";
const EXPECTED_PAIRING_FIX =
  "Pairing-based schemes are broken by Shor's algorithm; plan a migration to hash-based or lattice-based alternatives.";

describe("Quantum-Readiness Scanner", () => {
  describe("Solidity Fixtures", () => {
    it("vulnerable.sol triggers SOL-001, SOL-002, SOL-003 with correct line numbers", () => {
      const result = scan([{ path: "vulnerable.sol", content: vulnerableSol }]);

      const sol001 = result.findings.find((f) => f.ruleId === "SOL-001");
      const sol002 = result.findings.find((f) => f.ruleId === "SOL-002");
      const sol003 = result.findings.find((f) => f.ruleId === "SOL-003");

      expect(sol001).toBeDefined();
      expect(sol001?.line).toBe(8);
      expect(sol001?.snippet).toBe("return ecrecover(hash, v, r, s);");
      expect(sol001?.severity).toBe("high");
      expect(sol001?.fix).toBe(EXPECTED_SIGNATURE_FIX);

      expect(sol002).toBeDefined();
      expect(sol002?.line).toBe(4);
      expect(sol002?.snippet).toBe('import "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";');
      expect(sol002?.severity).toBe("high");
      expect(sol002?.fix).toBe(EXPECTED_SIGNATURE_FIX);

      expect(sol003).toBeDefined();
      expect(sol003?.line).toBe(11);
      expect(sol003?.snippet).toBe(
        "function permit(address owner, address spender, uint256 value, uint256 deadline, uint8 v, bytes32 r, bytes32 s) external {"
      );
      expect(sol003?.severity).toBe("medium");
      expect(sol003?.fix).toBe(EXPECTED_SIGNATURE_FIX);

      // Score: 100 - (15 + 15 + 7) = 63
      expect(result.score).toBe(63);
      expect(result.counts.high).toBe(2);
      expect(result.counts.medium).toBe(1);
    });

    it("clean.sol has score 100 and no findings other than info", () => {
      const result = scan([{ path: "clean.sol", content: cleanSol }]);

      expect(result.score).toBe(100);
      expect(result.findings.length).toBeGreaterThan(0);
      expect(result.findings.every((f) => f.severity === "info")).toBe(true);

      const sol006 = result.findings.find((f) => f.ruleId === "SOL-006");
      expect(sol006).toBeDefined();
      expect(sol006?.line).toBe(6);
      expect(sol006?.snippet).toBe("return keccak256(data);");
      expect(result.counts.critical).toBe(0);
      expect(result.counts.high).toBe(0);
      expect(result.counts.medium).toBe(0);
      expect(result.counts.low).toBe(0);
      expect(result.counts.info).toBe(1);
    });

    it("comment-only.sol has zero findings", () => {
      const result = scan([{ path: "comment-only.sol", content: commentOnlySol }]);

      expect(result.findings).toHaveLength(0);
      expect(result.score).toBe(100);
      expect(result.counts).toEqual({
        critical: 0,
        high: 0,
        medium: 0,
        low: 0,
        info: 0,
      });
    });
  });

  describe("Rust Fixtures", () => {
    it("vulnerable.rs triggers RS-001, RS-002, RS-003 with correct line numbers", () => {
      const result = scan([{ path: "vulnerable.rs", content: vulnerableRs }]);

      const rs003 = result.findings.find((f) => f.ruleId === "RS-003");
      const rs001 = result.findings.find((f) => f.ruleId === "RS-001");
      const rs002 = result.findings.find((f) => f.ruleId === "RS-002");

      expect(rs003).toBeDefined();
      expect(rs003?.line).toBe(2);
      expect(rs003?.snippet).toBe("use ed25519_dalek::Verifier;");
      expect(rs003?.severity).toBe("high");
      expect(rs003?.fix).toBe(EXPECTED_SIGNATURE_FIX);

      expect(rs001).toBeDefined();
      expect(rs001?.line).toBe(5);
      expect(rs001?.snippet).toBe("deps.api.secp256k1_verify(hash, sig, pubkey)?;");
      expect(rs001?.severity).toBe("high");
      expect(rs001?.fix).toBe(EXPECTED_SIGNATURE_FIX);

      expect(rs002).toBeDefined();
      expect(rs002?.line).toBe(6);
      expect(rs002?.snippet).toBe("deps.api.ed25519_verify(hash, sig, pubkey)?;");
      expect(rs002?.severity).toBe("high");
      expect(rs002?.fix).toBe(EXPECTED_SIGNATURE_FIX);

      // Score: 100 - (15 + 15 + 15) = 55
      expect(result.score).toBe(55);
      expect(result.counts.high).toBe(3);
    });

    it("clean.rs has score 100 and only info findings at most", () => {
      const result = scan([{ path: "clean.rs", content: cleanRs }]);

      expect(result.score).toBe(100);
      expect(result.findings.every((f) => f.severity === "info")).toBe(true);

      const rs006 = result.findings.find((f) => f.ruleId === "RS-006");
      expect(rs006).toBeDefined();
      expect(rs006?.line).toBe(1);
      expect(rs006?.snippet).toBe("use sha2::{Digest, Sha256};");
      expect(result.counts.high).toBe(0);
      expect(result.counts.info).toBe(1);
    });

    it("comments.rs has zero findings", () => {
      const result = scan([{ path: "comments.rs", content: commentsRs }]);

      expect(result.findings).toHaveLength(0);
      expect(result.score).toBe(100);
      expect(result.counts).toEqual({
        critical: 0,
        high: 0,
        medium: 0,
        low: 0,
        info: 0,
      });
    });
  });

  describe("JavaScript / TypeScript Fixtures", () => {
    it("vulnerable.ts triggers JS-001, JS-002, JS-003 with correct line numbers", () => {
      const result = scan([{ path: "vulnerable.ts", content: vulnerableTs }]);

      const js002 = result.findings.find((f) => f.ruleId === "JS-002");
      const js001 = result.findings.find((f) => f.ruleId === "JS-001");
      const js003 = result.findings.find((f) => f.ruleId === "JS-003");

      expect(js002).toBeDefined();
      expect(js002?.line).toBe(1);
      expect(js002?.snippet).toBe('import * as secp from "@noble/secp256k1";');
      expect(js002?.severity).toBe("high");
      expect(js002?.fix).toBe(EXPECTED_SIGNATURE_FIX);

      expect(js001).toBeDefined();
      expect(js001?.line).toBe(6);
      expect(js001?.snippet).toBe("const valid = verifyMessage(message, signature);");
      expect(js001?.severity).toBe("high");
      expect(js001?.fix).toBe(EXPECTED_SIGNATURE_FIX);

      expect(js003).toBeDefined();
      expect(js003?.line).toBe(7);
      expect(js003?.snippet).toBe("const account = privateKeyToAccount(privateKey);");
      expect(js003?.severity).toBe("medium");
      expect(js003?.fix).toBe(EXPECTED_SIGNATURE_FIX);

      // Score: 100 - (15 + 15 + 7) = 63
      expect(result.score).toBe(63);
      expect(result.counts.high).toBe(2);
      expect(result.counts.medium).toBe(1);
    });

    it("clean.ts has score 100 and no findings", () => {
      const result = scan([{ path: "clean.ts", content: cleanTs }]);

      expect(result.score).toBe(100);
      expect(result.findings).toHaveLength(0);
      expect(result.counts).toEqual({
        critical: 0,
        high: 0,
        medium: 0,
        low: 0,
        info: 0,
      });
    });

    it("comments.ts has zero findings", () => {
      const result = scan([{ path: "comments.ts", content: commentsTs }]);

      expect(result.findings).toHaveLength(0);
      expect(result.score).toBe(100);
      expect(result.counts).toEqual({
        critical: 0,
        high: 0,
        medium: 0,
        low: 0,
        info: 0,
      });
    });
  });

  describe("Mixed Scan & File Routing", () => {
    it("mixed scan of one .sol + one .rs + one .ts returns combined findings with correct file paths", () => {
      const result = scan([
        { path: "contracts/vulnerable.sol", content: vulnerableSol },
        { path: "src/vulnerable.rs", content: vulnerableRs },
        { path: "src/vulnerable.ts", content: vulnerableTs },
      ]);

      const filesInFindings = Array.from(new Set(result.findings.map((f) => f.file)));
      expect(filesInFindings).toContain("contracts/vulnerable.sol");
      expect(filesInFindings).toContain("src/vulnerable.rs");
      expect(filesInFindings).toContain("src/vulnerable.ts");

      const solFindings = result.findings.filter((f) => f.file === "contracts/vulnerable.sol");
      const rsFindings = result.findings.filter((f) => f.file === "src/vulnerable.rs");
      const tsFindings = result.findings.filter((f) => f.file === "src/vulnerable.ts");

      expect(solFindings.map((f) => f.ruleId)).toEqual(["SOL-002", "SOL-001", "SOL-003"]);
      expect(rsFindings.map((f) => f.ruleId)).toEqual(["RS-003", "RS-001", "RS-002"]);
      expect(tsFindings.map((f) => f.ruleId)).toEqual(["JS-002", "JS-001", "JS-003"]);
    });

    it("ignored paths produce no findings", () => {
      const ignoredPaths = [
        "node_modules/vuln.js",
        "foo/node_modules/bar/index.ts",
        "target/debug/app.rs",
        "crate/target/release/lib.rs",
        "dist/bundle.js",
        "build/out.js",
        ".git/hooks/check.js",
        ".next/server/pages.js",
        "app.test.ts",
        "service.spec.ts",
        "Vault.t.sol",
      ];

      for (const p of ignoredPaths) {
        expect(shouldIgnorePath(p)).toBe(true);

        const result = scan([
          { path: p, content: vulnerableSol + "\n" + vulnerableRs + "\n" + vulnerableTs },
        ]);
        expect(result.findings).toHaveLength(0);
      }
    });

    it("correctly routes extensions to languages", () => {
      expect(getLanguageForPath("test.sol")).toBe("solidity");
      expect(getLanguageForPath("test.rs")).toBe("rust");
      expect(getLanguageForPath("test.ts")).toBe("js");
      expect(getLanguageForPath("test.tsx")).toBe("js");
      expect(getLanguageForPath("test.js")).toBe("js");
      expect(getLanguageForPath("test.jsx")).toBe("js");
      expect(getLanguageForPath("test.mjs")).toBe("js");
      expect(getLanguageForPath("test.txt")).toBeNull();
    });

    it("at most one finding per rule per line", () => {
      // Multiple ecrecover calls on the same line
      const content = `contract DoubleRecovery {
    function verify(bytes32 h1, bytes32 h2) external {
        address a = ecrecover(h1, 27, 0, 0); address b = ecrecover(h2, 28, 0, 0);
    }
}`;
      const result = scan([{ path: "Double.sol", content }]);
      const sol001Findings = result.findings.filter((f) => f.ruleId === "SOL-001" && f.line === 3);
      expect(sol001Findings).toHaveLength(1);
    });
  });

  describe("Comment Stripper Fix", () => {
    it("preserves // and /* inside string literals (\"...\", '...', `...`) and preserves line numbers", () => {
      const content = [
        'const url1 = "https://x.com";',
        "const url2 = 'https://x.com';",
        "const url3 = `https://x.com`;",
        'const blockInStr = "/* not a comment */";',
        "// this is an actual comment",
        "const nextLine = 42;",
      ].join("\n");

      const stripped = stripComments(content);

      expect(stripped).toContain('"https://x.com"');
      expect(stripped).toContain("'https://x.com'");
      expect(stripped).toContain("`https://x.com`");
      expect(stripped).toContain('"/* not a comment */"');
      expect(stripped).not.toContain("this is an actual comment");

      const lines = stripped.split("\n");
      expect(lines).toHaveLength(6);
      expect(lines[0]).toBe('const url1 = "https://x.com";');
      expect(lines[1]).toBe("const url2 = 'https://x.com';");
      expect(lines[2]).toBe("const url3 = `https://x.com`;");
      expect(lines[3]).toBe('const blockInStr = "/* not a comment */";');
      expect(lines[4].trim()).toBe(""); // Comment was stripped to spaces
      expect(lines[5]).toBe("const nextLine = 42;");
    });
  });

  describe("Scoring", () => {
    it("scoring caps repeated findings at 3 per rule", () => {
      const mockFindings: Finding[] = Array.from({ length: 5 }, (_, i) => ({
        ruleId: "SOL-001",
        file: "test.sol",
        line: i + 1,
        snippet: `ecrecover_${i}`,
        severity: "high",
        title: "ecrecover",
        why: "why",
        fix: "fix",
      }));

      // Weight 15 * min(5, 3) = 45 deduction -> 100 - 45 = 55
      const score = calculateScore(mockFindings);
      expect(score).toBe(55);

      const counts = countSeverities(mockFindings);
      expect(counts.high).toBe(5);
    });

    it("clamps score between 0 and 100", () => {
      const makeFindings = (ruleId: string, count: number): Finding[] =>
        Array.from({ length: count }, (_, i) => ({
          ruleId,
          file: "test.sol",
          line: i + 1,
          snippet: "code",
          severity: "critical" as const,
          title: "critical issue",
          why: "why",
          fix: "fix",
        }));

      const heavyFindings = [
        ...makeFindings("R-1", 3),
        ...makeFindings("R-2", 3),
        ...makeFindings("R-3", 3),
        ...makeFindings("R-4", 3),
        ...makeFindings("R-5", 3),
      ];

      expect(calculateScore(heavyFindings)).toBe(0);
      expect(calculateScore([])).toBe(100);
    });

    it("correct severity weights are applied", () => {
      expect(SEVERITY_WEIGHTS.critical).toBe(25);
      expect(SEVERITY_WEIGHTS.high).toBe(15);
      expect(SEVERITY_WEIGHTS.medium).toBe(7);
      expect(SEVERITY_WEIGHTS.low).toBe(3);
      expect(SEVERITY_WEIGHTS.info).toBe(0);
    });
  });

  describe("Rule Metadata & Word Boundary Validation", () => {
    const allRules = [...solidityRules, ...rustRules, ...jsRules];

    it("all rules have global regex patterns, valid severity, and non-empty why/fix", () => {
      for (const rule of allRules) {
        expect(rule.pattern.global).toBe(true);
        expect(["critical", "high", "medium", "low", "info"]).toContain(rule.severity);
        expect(rule.why.length).toBeGreaterThan(10);
        expect(rule.fix.length).toBeGreaterThan(10);
      }
    });

    it("signature rules have the exact required migration advice", () => {
      const signatureRuleIds = [
        "SOL-001",
        "SOL-002",
        "SOL-003",
        "SOL-005",
        "RS-001",
        "RS-002",
        "RS-003",
        "JS-001",
        "JS-002",
        "JS-003",
        "JS-004",
      ];
      for (const id of signatureRuleIds) {
        const rule = allRules.find((r) => r.id === id);
        expect(rule?.fix).toBe(EXPECTED_SIGNATURE_FIX);
      }
    });

    it("pairing rules have the exact required migration advice", () => {
      const pairingRuleIds = ["SOL-004", "RS-004"];
      for (const id of pairingRuleIds) {
        const rule = allRules.find((r) => r.id === id);
        expect(rule?.fix).toBe(EXPECTED_PAIRING_FIX);
      }
    });

    it("all rules respect word boundaries and do not match substrings of longer names", () => {
      const negativeCases: Record<string, string> = {
        "SOL-001": "myecrecoverHelper(hash, v, r, s)",
        "SOL-002": "myECDSALibrary.recover(hash)",
        "SOL-003": "mypermitHelper(owner)",
        "SOL-004": "myecAddHelper(1, 2)",
        "SOL-005": "myisValidSignatureHelper(hash)",
        "SOL-006": "mykeccak256Helper(data)",
        "RS-001": "my_secp256k1_verify_helper(msg)",
        "RS-002": "ed25519_verify_helper(msg)",
        "RS-003": "let k256_value = 42;",
        "RS-004": "let my_bls12_381_token = 10;",
        "RS-005": "pub authority: MySigner<'info>,",
        "RS-006": "let sha2_digest_value = 1;",
        "JS-001": "myverifyMessageHelper(msg)",
        "JS-002": 'const secp256k1_desc = "not an import";',
        "JS-003": "myprivateKeyToAccount(pk)",
        "JS-004": "mypersonal_sign_custom()",
        "JS-005": "mykeccak256Function(data)",
      };

      for (const [id, code] of Object.entries(negativeCases)) {
        const rule = allRules.find((r) => r.id === id)!;
        const regex = new RegExp(rule.pattern.source, rule.pattern.flags);
        expect(regex.test(code)).toBe(false);
      }
    });

    it("all rules correctly match positive code examples", () => {
      const positiveCases: Record<string, string> = {
        "SOL-001": "ecrecover(hash, v, r, s)",
        "SOL-002": 'import "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";',
        "SOL-003": "permit(owner, spender, 100, deadline, v, r, s)",
        "SOL-004": "address(0x08).staticcall(data)",
        "SOL-005": "isValidSignature(hash, signature)",
        "SOL-006": "keccak256(data)",
        "RS-001": "deps.api.secp256k1_verify(msg, sig, pk)",
        "RS-002": "deps.api.ed25519_verify(msg, sig, pk)",
        "RS-003": "use ed25519_dalek::Signer;",
        "RS-004": "bls12_381::G1Affine::prime_subgroup_generator()",
        "RS-005": "pub authority: Signer<'info>,",
        "RS-006": "use sha2::{Digest, Sha256};",
        "JS-001": "verifyMessage(msg, sig)",
        "JS-002": 'import * as secp from "@noble/secp256k1";',
        "JS-003": "privateKeyToAccount(pk)",
        "JS-004": "personal_sign",
        "JS-005": "crypto.createHash('sha256')",
      };

      for (const [id, code] of Object.entries(positiveCases)) {
        const rule = allRules.find((r) => r.id === id)!;
        const regex = new RegExp(rule.pattern.source, rule.pattern.flags);
        expect(regex.test(code)).toBe(true);
      }
    });

    it("scans every fixture and produces expected findings across all fixtures", () => {
      const allFixtures = [
        { path: "vulnerable.sol", content: vulnerableSol },
        { path: "clean.sol", content: cleanSol },
        { path: "comment-only.sol", content: commentOnlySol },
        { path: "vulnerable.rs", content: vulnerableRs },
        { path: "clean.rs", content: cleanRs },
        { path: "comments.rs", content: commentsRs },
        { path: "vulnerable.ts", content: vulnerableTs },
        { path: "clean.ts", content: cleanTs },
        { path: "comments.ts", content: commentsTs },
      ];

      const result = scan(allFixtures);

      const table = result.findings.map((f) => ({
        rule: f.ruleId,
        file: f.file,
        line: f.line,
      }));

      expect(table).toEqual([
        { rule: "RS-006", file: "clean.rs", line: 1 },
        { rule: "SOL-006", file: "clean.sol", line: 6 },
        { rule: "RS-003", file: "vulnerable.rs", line: 2 },
        { rule: "RS-001", file: "vulnerable.rs", line: 5 },
        { rule: "RS-002", file: "vulnerable.rs", line: 6 },
        { rule: "SOL-002", file: "vulnerable.sol", line: 4 },
        { rule: "SOL-001", file: "vulnerable.sol", line: 8 },
        { rule: "SOL-003", file: "vulnerable.sol", line: 11 },
        { rule: "JS-002", file: "vulnerable.ts", line: 1 },
        { rule: "JS-001", file: "vulnerable.ts", line: 6 },
        { rule: "JS-003", file: "vulnerable.ts", line: 7 },
      ]);
    });
  });
});
