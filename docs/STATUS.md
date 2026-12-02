# Implementation handoff — 2 December 2026

See the [submission audit](AUDIT.md) for the latest checks and remaining requirements.

QoreScan is now a functional local application for **quantum-migration discovery and verifiable evidence**, rather than a dashboard that labels a high pattern score as quantum safety.

## Implemented

- Redesigned desktop/mobile interface, accessible controls, readable findings, migration tasks, transparent rules, methodology and recoverable errors.
- Private browser-worker scans for pasted/uploaded Solidity, Rust and JS/TS source. Explicit coverage, skipped-file reasons and bounded input.
- Selected imported-alias detection, literal masking and case-insensitive dependency filtering, preserving the original fixture behaviour.
- Public GitHub inspection pinned to a commit, with bounded downloads, timeouts, public-repository enforcement and disclosed gaps.
- Versioned evidence JSON with per-file SHA-256 manifests, canonical report digest, structural validation and tamper rejection.
- SARIF export, CI CLI with high-severity exit code, migration-plan grouping and baseline comparison that does not treat line movement as a fix.
- Optional device history, off by default, individual deletion, export and clearing.
- QoreX native hybrid receipt submission and independent indexed-memo verification. Successful receipt pointers travel with later exports and history; they are checked independently of the report digest.
- Optional QoreX EVM ScanRegistry anchoring with chain checks, simulation, receipt confirmation and read-back verification.
- Separate owner-scoped PqcReportRegistry with current registered, possession-proven ML-DSA-87 key verification; domain/chain/contract/owner/report/nonce/expiry binding; fail-closed precompiles; a local signing CLI.
- Updated Next.js 16.4.6 / React 19.3.1, Vitest 4.1.12, aligned viem integration, patched WebSocket dependencies, HTTP response headers and CI workflow.
- MIT licence, starter/library credits, threat model, recording script, submission checklist, SVG/PNG artwork and actual app screenshots.

## Verified

| Check | Result |
| --- | --- |
| TypeScript: contracts/scripts, scanner, web | Passed |
| Scanner/evidence/repository tests | 34 passed |
| Contract and SDK cryptography tests | 15 passed |
| Actual ML-DSA-87 valid/altered/key/signature cases | Passed using the official SDK |
| Browser worker privacy | No `/api/scan` request during local inspection |
| Chrome end-to-end flow | Scan, findings, export/import, tamper rejection, migration, baseline, missing wallet, downgraded shield, receipt fixture, opt-in history, rules and mobile navigation passed |
| Mobile layout | No horizontal overflow at 390 px |
| Live scan HTTP route | Valid input, invalid JSON, unsupported source, oversized file, URL guard and response headers passed |
| Live public GitHub route | 15 files scanned from NomicFoundation/hardhat-boilerplate at commit `638fd58ec882990d3b654d45e37907eb15695bd2`; report digest independently recomputed and matched |
| CLI | Evidence, SARIF and `--fail-on-high` exit status passed |
| Production build | Next.js production compilation, type checking and page generation passed |

Browser wallet/receipt checks use explicitly controlled fixtures. Solidity precompile policy tests use explicitly labelled mocks; real SDK cryptographic verification is tested separately. These tests are **not** evidence of a live QoreChain attestation.

## Current boundary

The app runs locally. No public deployment, real wallet approval, live hybrid receipt, live registry deployment, or live PQC attestation is claimed. The existing root deployer is a **zero-key placeholder**, and no secrets were created or replaced. `npm run testnet:status` reports this explicitly. The official faucet requires signing in; the app's native receipt flow is ready for a funded QoreX testnet account.

An independent two-stage QCAI audit, a recorded video and actual hackathon form submission are still owner actions. `docs/DEMO.md` supplies the recording script; `docs/SUBMISSION.md` lists the real evidence to attach. The app should not be described as meeting every advanced-track requirement until those are done.

## Dependency advisory left visible

The critical test-runner advisories and WebSocket advisory were addressed. `npm audit --omit=dev` still reports **one high advisory for Zod 3.25.76**, also required by Hardhat's toolchain. Full audit includes the dependent Hardhat package chain. The application does not directly use Zod, and its HTTP limits are enforced independently. A blanket override to Zod 4 was deliberately avoided because Hardhat packages declare Zod 3 compatibility. Review the upstream resolution before broadly exposing development tooling; this is not a zero-advisory claim.

## Run and review

```sh
npm ci
npm run build:contracts
npm run typecheck
npm test
npm run test:cli
npm run dev
# http://localhost:3000
```

Browser smoke checks require an installed Chromium browser and a running app on port 3100, or `QORESCAN_URL`. `CHROME_PATH` can select a browser. Run `npm run test:browser`; the script uses its own isolated headless profile, never the user's normal wallet/browser. For API checks run `npm run test:http`; set `QORESCAN_LIVE_GITHUB=1` only when you also want a real public repository request. The API allows ten scans per client per ten minutes per process, so repeated smoke runs may need a fresh process or cooldown.

For production: `npm run build`, then `npm --workspace web start`. Use a Node-compatible Next.js host, set `NEXT_PUBLIC_APP_URL` to its HTTPS origin, optionally configure `GITHUB_TOKEN`, and use a shared edge limiter for multi-instance hosting. Local inspection requires localhost/HTTPS for Web Crypto and workers.

## Suggested first live demonstration

1. Start the app, inspect the supplied Solidity sample and export evidence.
2. Open Verify evidence and connect a funded QoreX account on Diana testnet.
3. Anchor the fingerprint, approve the fee and wait for indexing.
4. Verify the real native receipt, then export again to include its transaction pointer.
5. Keep that JSON, public address and transaction hash for the submission/video.

For the advanced contract flow, configure a genuine testnet deployer with the matching PQC secret, register its key/open a window through the supported helper, deploy PqcReportRegistry and run `npm run attest:pqc -- report.json 0xRegistry`. Record the actual confirmed transaction rather than presenting a mock as a live proof.
