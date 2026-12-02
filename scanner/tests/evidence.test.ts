import { describe, it, expect } from "vitest";
import { scan } from "../src/engine.js";
import {
  canonicalize,
  createReport,
  verifyBundle,
  posture,
  compareReports,
  toSarif,
  validateFiles,
} from "../src/report.js";

describe("Evidence and honest coverage", () => {
  it("does not call unsupported files clean", async () => {
    const files = [{ path: "notes.txt", content: "nothing" }];
    expect(posture(scan(files)).label).toBe("No analysis coverage");
    await expect(createReport(files, "notes")).rejects.toThrow("No supported");
  });
  it("records skipped, empty, duplicate and Windows paths", () => {
    const result = scan([
      { path: "a.sol", content: "ecrecover(h,v,r,s);" },
      { path: "a.sol", content: "ecrecover(h,v,r,s);" },
      { path: "NODE_MODULES\\a.sol", content: "ecrecover(h,v,r,s);" },
      { path: "empty.rs", content: "" },
    ]);
    expect(result.coverage).toMatchObject({
      scanned: 1,
      submitted: 4,
      complete: false,
    });
    expect(result.coverage?.skipped).toHaveLength(3);
    expect(result.counts.high).toBe(1);
    expect(posture(result).tone).toBe("danger");
  });
  it("detects known imported aliases but ignores a literal containing a call", () => {
    const result = scan([
      {
        path: "auth.ts",
        content:
          'import { verifyMessage as verify } from "viem";\nverify(message, signature);\nconst example = "verifyMessage(message,signature)";',
      },
    ]);
    expect(
      result.findings.filter((f) => f.ruleId === "JS-001").map((f) => f.line),
    ).toEqual([2]);
  });
  it("canonicalises nested keys and detects tampering", async () => {
    expect(canonicalize({ z: 1, a: { y: 2, b: 3 } })).toBe(
      '{"a":{"b":3,"y":2},"z":1}',
    );
    const bundle = await createReport(
      [{ path: "a.sol", content: "ecrecover(h,v,r,s);" }],
      "example",
    );
    expect(await verifyBundle(JSON.parse(JSON.stringify(bundle)))).toEqual(
      bundle,
    );
    bundle.report.result.score = 100;
    await expect(verifyBundle(bundle)).rejects.toThrow(
      "Integrity check failed",
    );
  });
  it("does not treat line movements or duplicate occurrences as fixes", () => {
    const a = scan([
      { path: "a.sol", content: "ecrecover(h,v,r,s);\necrecover(h,v,r,s);" },
    ]);
    const b = scan([{ path: "a.sol", content: "\n\necrecover(h,v,r,s);" }]);
    const delta = compareReports(a, b);
    expect(delta.persistent).toBe(1);
    expect(delta.resolved).toHaveLength(1);
    expect(delta.introduced).toHaveLength(0);
  });
  it("exports SARIF with source positions and enforces byte limits", async () => {
    const bundle = await createReport(
      [{ path: "a.sol", content: "ecrecover(h,v,r,s);" }],
      "example",
    );
    expect(
      toSarif(bundle.report).runs[0].results[0].locations[0].physicalLocation
        .region.startLine,
    ).toBe(1);
    expect(() =>
      validateFiles([{ path: "a.sol", content: "é".repeat(110000) }]),
    ).toThrow("200 KB");
    expect(() =>
      validateFiles([
        { path: "a.sol", content: "x" },
        { path: "a.sol", content: "y" },
      ]),
    ).toThrow("Duplicate");
  });
  it("preserves portable receipt pointers without pretending they are authenticated by the report hash", async () => {
    const bundle = await createReport(
      [{ path: "a.sol", content: "ecrecover(h,v,r,s);" }],
      "example",
    );
    const withReceipt = {
      ...bundle,
      receipts: [
        { kind: "native", chainId: 9800, transactionHash: "a".repeat(64) },
      ],
    };
    const verified = await verifyBundle(withReceipt);
    expect(verified.digest).toBe(bundle.digest);
    expect(verified.receipts).toHaveLength(1);
    withReceipt.receipts[0].transactionHash = "invalid";
    await expect(verifyBundle(withReceipt)).rejects.toThrow(
      "Invalid receipt pointer",
    );
  });
});

it("keeps long source lines portable in exported evidence", async () => {
  const source = " ".repeat(300) + "ecrecover(h,v,r,s);" + "x".repeat(21000);
  const bundle = await createReport(
    [{ path: "long.sol", content: source }],
    "long",
  );
  expect(bundle.report.result.findings[0].snippet).toContain("ecrecover");
  expect(bundle.report.result.findings[0].snippet.length).toBeLessThan(244);
  await expect(
    verifyBundle(JSON.parse(JSON.stringify(bundle))),
  ).resolves.toEqual(bundle);
});

it("stops dense scans with an explicit limit before building an oversized report", () => {
  expect(() =>
    scan([
      { path: "dense.sol", content: "ecrecover(h,v,r,s);\n".repeat(5001) },
    ]),
  ).toThrow("More than 5,000 findings");
});
