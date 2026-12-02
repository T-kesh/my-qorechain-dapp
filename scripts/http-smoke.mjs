import assert from "node:assert/strict";
import { createHash } from "node:crypto";
const base = process.env.QORESCAN_URL || "http://127.0.0.1:3100";
const post = (path, body) =>
  fetch(`${base}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: typeof body === "string" ? body : JSON.stringify(body),
    signal: AbortSignal.timeout(75000),
  });
let response = await post("/api/scan", {
  files: [{ path: "test.sol", content: "ecrecover(h,v,r,s);" }],
});
assert.equal(response.status, 200);
const scan = await response.json();
assert.equal(scan.counts.high, 1);
assert.equal(scan.coverage.scanned, 1);
assert.equal(response.headers.get("cache-control"), "no-store");
assert.equal(response.headers.get("x-content-type-options"), "nosniff");
assert.equal((await post("/api/scan", "{")).status, 400);
assert.equal(
  (
    await post("/api/scan", {
      files: [{ path: "readme.txt", content: "unsupported" }],
    })
  ).status,
  422,
);
assert.equal(
  (
    await post("/api/scan", {
      files: [{ path: "big.sol", content: "x".repeat(204801) }],
    })
  ).status,
  400,
);
assert.equal(
  (await post("/api/repo", { url: "https://example.com/untrusted/repo" }))
    .status,
  400,
);
console.log(
  "PASS: live scan API, coverage, bounded input, malformed JSON, unsupported files, URL guard and response headers.",
);
if (process.env.QORESCAN_LIVE_GITHUB === "1") {
  response = await post("/api/repo", {
    url: "https://github.com/NomicFoundation/hardhat-boilerplate",
  });
  const data = await response.json();
  if (!response.ok)
    throw new Error(
      `Live GitHub check: HTTP ${response.status}: ${data.error}`,
    );
  assert.match(data.report.source.commit, /^[0-9a-f]{40}$/);
  assert.ok(data.report.result.coverage.scanned > 0);
  function canonical(value) {
    if (Array.isArray(value)) return `[${value.map(canonical).join(",")}]`;
    if (value && typeof value === "object")
      return `{${Object.keys(value)
        .sort()
        .map((key) => `${JSON.stringify(key)}:${canonical(value[key])}`)
        .join(",")}}`;
    return JSON.stringify(value);
  }
  assert.equal(
    data.digest,
    `0x${createHash("sha256").update(canonical(data.report)).digest("hex")}`,
  );
  console.log(
    `PASS: real public GitHub repository, commit ${data.report.source.commit}, ${data.report.result.coverage.scanned} files, independently recomputed SHA-256 digest.`,
  );
}
