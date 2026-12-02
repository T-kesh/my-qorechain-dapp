# QoreScan submission audit

Audit date: 2 December 2026. The local release passes the application checks below. Submission still needs a public branch with this release, a QoreChain Diana deployment and hybrid transaction, the video, and a completed project entry.

Read the [event rules](https://build.qorechain.io/rules), [category requirements](https://build.qorechain.io/prizes), and [submission steps](SUBMISSION.md). The published deadline is 3 December at 00:59 Lagos time (2 December at 23:59 UTC).

## Audit results

| Area | Result and evidence |
| --- | --- |
| Clean checkout | Installed the lockfile into a tracked-files snapshot with no project secrets, generated Next.js files, or Solidity artifacts. `npm run check` passed on Node 24.22.1. CI uses Node 22. |
| Scanner and evidence | 39 tests passed, covering the Solidity, Rust and JS/TS fixtures, aliases, limits, coverage, report portability, tamper rejection and receipt parsing. Long snippets are clipped and dense scans stop with a clear limit. |
| Browser | The built application passed the Chrome workspace, local worker, mixed-language uploads, migration comparison, export/import, tampered report, wallet response, chain receipt fixture, history, rules and mobile checks. Local pasted code stayed in the browser. |
| Repository and HTTP | The production API accepted valid scans and rejected malformed JSON, oversized or unsupported inputs and invalid repository URLs. A live public-repository scan read 15 files at a pinned commit. An independent digest calculation matched the report. |
| CLI | Directory and single-file scans, JSON, SARIF, and the high-severity exit status passed. |
| Contracts | All 15 Hardhat and SDK cryptography tests passed. Both Ignition deployment recipes ran successfully on the local simulator. A public test mnemonic produced the same deployer address in Hardhat and the SDK. Contract PQC tests use mock precompiles. The SDK tests separately exercised actual ML-DSA-87 signatures. |
| Testnet connectivity | Diana's public EVM RPC returned chain ID 9800. The native REST endpoint served a published third-party transaction with the validator verification event and a 4,627-byte ML-DSA-87 signature. Both endpoints allowed the local browser origin. |
| Live QoreScan proof | Pending. The project's existing deployer configuration is a placeholder and no QoreScan evidence transaction or deployment address was provided. The browser's wallet and validator response tests use fixtures. |
| Public source | The configured GitHub repository was accessible without authentication. At the audit it served commit `55075d4` on `master`. A Git dry run confirmed the local branch can fast-forward it. |
| Submission materials | README, MIT license, starter/library credits, featured image, screenshots, demo script, threat model, and AI usage disclosure are present. Video, completed registration and submitted project page are pending. |

## Issues fixed

- A clean checkout now builds contract metadata and generates the Next.js route types before TypeScript checks. CI runs the same command used for the audit.
- A long line or dense result could produce a report the app could not re-import. Scans now bound snippets and findings, check report size, and export compact JSON. The CLI checks file size before reading and accepts one file or a directory.
- Native receipt verification now matches the indexed transaction hash, digest and self-transfer. It reports hybrid verification when the transaction contains both expected signature lengths and the validator event names the correct sender.
- The Hardhat testnet deployer and window helper now derive the same account from a configured mnemonic. The window helper accepts an optional contract address for a scoped attestation window after deployment.

## Remaining risks and scope

The scanner uses source patterns and can miss cryptography behind dependencies, wrappers and dynamic code. A clean report means there were no matches within its stated coverage. Reports may include source snippets and users should review them before sharing. Public API rate limits are process-local and a multi-instance host needs a shared limiter. The native receipt validator check trusts the public Diana REST response.

The production dependency audit still reports the upstream Zod 3 high-severity advisory. Hardhat currently requires Zod 3. The application does not use Zod to validate incoming scans and the audit retained the upstream-compatible resolution. [Advisory](https://github.com/advisories/GHSA-mrhx-c7xc-m3w5).

Quantum Pass is the category the current workflow targets. The advanced Post-Quantum dApp submission also requires its two-stage QCAI audit and evidence of a scoped, live PQC verification flow. [Category requirements](https://build.qorechain.io/prizes).
