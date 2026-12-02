# QoreScan — Quantum Migration Lab

**Find the risk. Prove the progress.**

QoreScan helps developers inspect classical cryptography, prioritise post-quantum migration work, and keep independently checkable evidence of what they inspected. Local source stays in a browser worker. Reports bind findings, coverage, source fingerprints and engine version; a QoreX transaction can anchor the report fingerprint on QoreChain Diana.

Independent community hackathon project. Not an official QoreChain product or an extension of the separate [QoreScan Community tool](https://docs.qorechain.io/developer-tools/qorescan/). This project focuses on application source, migration workflow, report comparison and evidence receipts.

![QoreScan featured artwork](web/public/featured.svg)

## Run locally

Use Node **22.13+** and npm. Node 22 LTS is used in CI.

```sh
npm ci
npm run dev
# Open http://localhost:3000
```

No wallet, secrets, GitHub token or deployed contract is needed for local scans, migration plans, evidence exports, or baseline comparison. Use localhost or HTTPS: workers and Web Crypto need a secure context.

```sh
npm run build:contracts
npm run typecheck
npm test
npm run build:web
npm --workspace web start
```

`npm run check` runs type checks, tests and both builds. The command builds contract metadata and generates Next.js types from a clean checkout.

## What works

| Workflow | Behaviour |
| --- | --- |
| Paste or upload | Browser-only worker; Solidity, Rust, JS/TS; up to 200 files, 200 KB per file, 2 MB combined |
| Public GitHub repository | Server fetches the default branch pinned to an immutable commit; bounded downloads; failed files disclosed; truncated trees refused |
| Findings | Search and severity filters; file/line/snippet, explanation and migration direction; 17 transparent rules |
| Migration plan | Tasks grouped by rule, ordered by severity, with affected files and acceptance criteria |
| Baseline comparison | Import an earlier verified report; track removed, new and unchanged observations without treating line movement as a fix |
| Evidence | Deterministic SHA-256 digest; per-file source fingerprints; verified JSON imports; SARIF 2.1.0 export |
| History | Session history; optional device persistence off by default; up to 15 reports; individual deletion and clear |
| Native receipt | QoreX hybrid-signed 1 uqor self-transfer, report digest in memo; independently read the indexed memo from testnet |
| EVM registry | Optional ScanRegistry anchoring, receipt confirmation and read-back verification through QoreX EVM |
| Contract PQC attestation | PqcReportRegistry checks a report-bound ML-DSA-87 signature against the owner's current registered, possession-proven key |
| CI integration | CLI evidence/SARIF export, high-severity exit status, GitHub Actions validation workflow |

## A two-minute demo

1. Open the workspace and inspect the Solidity example. Show the classical exposure, exact source evidence and disclosed coverage.
2. Open **Migration plan**. Explain the difference between pattern detection and a reviewed security fix.
3. Use **Try migration demo**. It compares an illustrative classical implementation with a PQC approval pattern; it does not auto-fix the user's code.
4. Export evidence JSON. Import it in **Verify evidence** to recompute its fingerprint. Editing a field without updating the digest fails verification.
5. Connect QoreX on **testnet**. Anchor the fingerprint with the native receipt action, approve the fee, and verify its indexed transaction hash.

See [docs/DEMO.md](docs/DEMO.md) for the recording script and [docs/SUBMISSION.md](docs/SUBMISSION.md) for submission requirements and evidence to collect. No live deployment or hybrid transaction is claimed until you supply and verify its real address/hash.

## QoreX native hybrid receipts

Install QoreX or open the app through its HTTPS dApp browser. Select **QoreChain Diana testnet**, fund the account with faucet QOR, and connect. The app uses `window.qorex.native`; QoreX holds the signing keys and handles hybrid signing.

The receipt sends **1 uqor to the same address** and includes `qorescan/evidence/v1:0x…` in the transaction memo. The network fee is separate and displayed by the wallet. No source, snippets or scores are placed on chain. The app only reports a hybrid receipt when QoreX returns `shielded`; downgraded/unknown protection is surfaced as an error with the transaction hash.

Receipt verification checks the transaction succeeded, its memo equals the imported report fingerprint, and it contains the expected self-transfer. The app also checks the hybrid verification event from Diana validators and the lengths of both signatures. Successful receipt pointers are attached to the report envelope and included in subsequent exports/history, so importing the JSON pre-fills its transaction hash. These post-anchoring pointers sit outside the report digest and always require independent chain verification.

Current QoreX manages key registration and standing EVM windows inside the wallet; websites cannot request those administrative messages. The UI does not pretend to open them.

## Optional EVM registries

For Quantum Pass, deploy ScanRegistry on Diana and record its address. Configure one funded testnet deployer in root `.env` using `.env.example`. The testnet deployer and window helper both use QORE_MNEMONIC when present. Otherwise configure PRIVATE_KEY and its matching PQC recovery code.

```sh
npm run window -- status
# If this is your new account, follow the helper's registration requirements:
npm run window -- register
npm run window -- open
npm run deploy:testnet
```

`deploy:testnet` deploys `ScanRegistry`, not the starter Counter. Record the address and deployment transaction. Set `NEXT_PUBLIC_SCAN_REGISTRY_ADDRESS` in `web/.env.local` and rebuild, or paste the address in the evidence panel. The UI pins all registry operations to **chain 9800** and confirms receipts. First anchoring is globally unique per hash; this legacy registry is a timestamp record, not a claim of report authorship.

### Stronger, owner-scoped contract attestations

```sh
npm run deploy:pqc:testnet
npm run window -- open 0xYourPqcReportRegistry
npm run attest:pqc -- qorescan-evidence.json 0xYourPqcReportRegistry
```

`PqcReportRegistry` obtains the **owner's registered key from `pqcKeyStatus`** at `0x…0a02`, requires algorithm 1, a 2592-byte key and proof of possession, and checks the 4627-byte signature with `pqcVerify` at `0x…0a01`. Empty or inactive precompiles fail closed. The message binds domain, chain, contract, owner, digest, owner nonce and expiry. Owner-scoped storage prevents another owner from taking a report slot. Anyone may relay a valid proof; a proof cannot change its named owner. Key rotation automatically affects subsequent attestations.

The CLI derives the **existing** PQC key from local configuration, obtains the exact message from the contract, signs it with the official SDK, simulates, sends and waits for confirmation. It does not open windows automatically. Use a funded unified testnet account whose registered key matches that local configuration. Keys never pass through the web server. This advanced path is separate from the wallet-only native receipt demo.

## CLI and CI

```sh
npm run scan -- ./examples/legacy
npm run scan -- ./examples/legacy --sarif
npm run scan -- ./examples/legacy --fail-on-high
```

CLI writes JSON to stdout; invoke `npx tsx scripts/scan.ts …` directly when redirecting stdout without npm's script banner. Exit codes: 0 scan completed, 1 invalid input/error, 2 high/critical findings when `--fail-on-high` is set. Symlinks, build outputs, dependencies and configured test suffixes are excluded. Oversized selections fail instead of silently passing CI.

## Architecture and privacy

```text
scanner/src/          shared deterministic rules, scanning, scoring, evidence and exports
web/workers/          browser-only local analysis
web/lib/repository.ts bounded, commit-pinned public GitHub inspection
web/lib/chain.ts      QoreX detection, native receipts and optional EVM registry
contracts/           timestamp registry + owner-scoped PQC attestation registry
test/                simulated contract boundaries and real SDK ML-DSA tests
scanner/tests/       fixtures, evidence, coverage and mocked GitHub transport tests
scripts/             CLI, testnet authorization helper and PQC attestation
docs/                threat model, demo and submission handoff
```

Report JSON includes **matched source snippets**, not full source. History is opt-in for persistence and lives only in the current browser's storage. GitHub downloads pass through the server in memory; there is no report database. Server logs/hosting and browser extensions remain outside the application's privacy guarantees. RPC providers can observe chain reads; chain writes are public and permanent. Fingerprints of public or guessable source are not encryption.

`GITHUB_TOKEN` in `web/.env.local` is optional and server-only. Use a least-privilege public-read token; private repositories are explicitly refused even if that token could read them. API request bodies, upstream reads, file counts and run duration are bounded. The per-process rate limiter is an abuse guard; use a trusted edge/shared limiter for public multi-instance hosting.

## Analysis boundaries

The engine uses heuristic textual rules, comment stripping, basic literal masking and selected imported-alias recognition. It does not build a full AST, resolve dependencies, track data flow, execute code or prove exploitability. Complex aliases, template interpolation, nested Rust comments and unfamiliar libraries may be missed. A low number of findings is not evidence of post-quantum security.

Pattern score: start at 100; subtract critical 25, high 15, medium 7, low 3, info 0; cap at three occurrences per rule; clamp to 0–100. **Any high finding still produces an exposure warning even if the index is high.** Unsupported-only/empty inputs are refused. Partial coverage is shown prominently. Comparison counts removed observations, not verified fixes; missing files are flagged as a scope change.

See [docs/THREAT_MODEL.md](docs/THREAT_MODEL.md). Local tests use explicitly labelled mocked chain precompiles to exercise Solidity policy, and real SDK signatures separately. A successful local test does not establish live precompile compatibility or a completed two-stage QCAI audit.

## Credits and licence

MIT; see [LICENSE](LICENSE). Built on the QoreChain Hardhat starter (`create-qorechain-dapp`), official `@qorechain/sdk`, `@qorechain/evm`, QoreX, Hardhat, viem, Next.js, React, Tailwind CSS, Lucide and Vitest. Cryptographic primitives are provided by the official SDK and its dependencies; this project does not implement a new signature algorithm. See [AI_USAGE.md](AI_USAGE.md) for the AI-assisted workflow and human responsibilities.

Official references: [QoreX integration](https://docs.qorechain.io/qorex/dapp-integration/), [EVM precompiles and activation](https://docs.qorechain.io/developer-guide/evm-precompiles/), [hackathon requirements](https://build.qorechain.io/prizes).
