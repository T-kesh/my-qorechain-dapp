import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
function run(flags = []) {
  const result = spawnSync(
    process.execPath,
    ["--import", "tsx", "scripts/scan.ts", "examples/legacy", ...flags],
    { encoding: "utf8", windowsHide: true },
  );
  if (result.error) throw result.error;
  return {
    status: result.status,
    data: JSON.parse(result.stdout),
    error: result.stderr,
  };
}
const evidence = run();
assert.equal(evidence.status, 0, evidence.error);
assert.equal(evidence.data.report.schema, "qorescan/evidence/v1");
assert.equal(evidence.data.report.result.counts.high, 1);
assert.equal(evidence.data.report.result.coverage.scanned, 1);
const sarif = run(["--sarif"]);
assert.equal(sarif.status, 0);
assert.equal(sarif.data.version, "2.1.0");
assert.ok(sarif.data.runs[0].results.some((f) => f.ruleId === "SOL-001"));
assert.equal(run(["--fail-on-high"]).status, 2);
console.log(
  "PASS: CLI evidence export, SARIF positions and high-severity CI exit status.",
);
