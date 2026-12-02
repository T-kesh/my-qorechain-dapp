# AI Usage: QoreScan

QoreScan is a quantum-readiness scanner for smart contracts and code repositories (Solidity, Rust, and JS/TS) with a Next.js web UI and an onchain report-anchoring contract (`ScanRegistry`) targeting the QoreChain testnet. It was built by Joseph with several AI coding and chat agents under human direction. Each agent documents its own work in this file.

## How this file works

Each agent appends exactly one entry in the Agent Log, between the `<!-- AGENT-LOG-START -->` and `<!-- AGENT-LOG-END -->` markers. Entries are append-only. Agents never edit each other's entries or the Human contribution section. Only Joseph edits the Human contribution section.

## Project at a glance (reconstructed from the repo)

Reconstructed from repository state on 2026-11-29, not from a session log.

Top-level folders and their purpose:
- `contracts/`: Solidity smart contracts (`Counter.sol`, `ScanRegistry.sol`).
- `ignition/`: Hardhat Ignition deployment modules (`modules/Counter.ts`, `modules/ScanRegistry.ts`).
- `scanner/`: Standalone TypeScript static analysis workspace (`src/` rules, comment-stripping engine, and scoring; `tests/` Vitest suite and fixtures).
- `scripts/`: Utility scripts (`window.ts` for QoreChain EVM authorisation window management).
- `test/`: Hardhat `node:test` + `viem` contract tests (`Counter.ts`, `ScanRegistry.ts`).
- `web/`: Next.js 14 App Router web UI and API routes (`/api/scan`, `/api/repo`).
- `artifacts/`, `cache/`, `node_modules/`: Generated build and dependency directories.

Languages used:
- Solidity (`0.8.28` / `^0.8.24`) for smart contracts, TypeScript and TSX (React) for the Hardhat tests, scanner core, and Next.js frontend, plus CSS (Tailwind). The scanner itself analyzes `.sol` (Solidity), `.rs` (Rust), and `.ts`/`.tsx`/`.js`/`.jsx`/`.mjs` (JS/TS) source files.

Test commands and real test counts (run on 2026-11-29):
- `npm run test:scanner`: **23 tests** (`scanner/tests/scanner.test.ts`, Vitest) — 23 passed.
- `npx hardhat test`: **8 tests** (`test/Counter.ts` has 2 tests, `test/ScanRegistry.ts` has 6 tests, `node:test` + `viem`) — 8 passing.

## Tools and roles

| Tool / platform | Model | Role |
| --- | --- | --- |
| Claude (Anthropic chat) | Sonnet 5.5 Medium | Project planning, rule specifications, prompt writing, reviewing agent reports |
| Google Antigravity | Gemini 3.8 Flash (Nov 21) & Gemini 4 Hydrogen (Nov 26–29) | Scanner core, scaffold merge, Web UI (build, redesign, optimization), project rename (`qorescan`), `ScanRegistry` contract, `AI_USAGE.md` |
| Gemini (chat) | Gemini 4 Neon | Research and verification of Fest rules and QoreChain docs |
| ChatGPT | unknown [TO BE CONFIRMED BY JOSEPH] | Partial prompting for the Web UI |

## Workflow

1. Joseph picked the idea after rejecting several others.
2. Specs and prompts were written with Claude.
3. Code was written by coding agents.
4. Each agent had to produce a plain-English self-check report.
5. Joseph ran tests himself and moved work into a clean repo.
6. Fest rules and QoreChain facts were researched and cross-checked.

## Agent Log

<!-- AGENT-LOG-START -->
### Agent entry: Google Antigravity, Gemini 3.8 Flash, 2026-11-21 18:35
**Task given:** Build the quantum-readiness scanner core (`scanner/`), extend it to Rust and JS/TS with string-safe comment stripping, merge it into the Hardhat scaffold (`my-qorechain-dapp`), build the initial Next.js `web/` app, and perform a complete dark-first frontend redesign into modular components.
**What I did:**
- **Scanner core (`scanner/`):** Built `scanner/src/types.ts`, `scanner/src/engine.ts`, `scanner/src/scoring.ts`, `scanner/src/rules/{solidity,rust,js}.ts` (17 rules: `SOL-001`–`SOL-006`, `RS-001`–`RS-006`, `JS-001`–`JS-005`), and `scanner/tests/scanner.test.ts` (23 Vitest tests + fixtures).
- **Hardhat scaffold merge:** Integrated `scanner/` as an npm workspace in `package.json`, created `.gitignore`, verified `npm run test:scanner` and `npx hardhat test`, and created commit `292043d Scaffold + scanner core`.
- **Web UI & Redesign (`web/`):** Created the Next.js 14 App Router app (`web/app/page.tsx`, `layout.tsx`, `globals.css`, `api/scan/route.ts`, `api/repo/route.ts`, `next.config.mjs`, `tailwind.config.ts`, `.env.example`), then redesigned it into modular components under `web/components/` (`layout/`, `scanner/`, `report/`, `rules/`, `history/`, `docs/`, `settings/`, `ui/`) with `lucide-react`.
**Commands I ran:**
- `npm --workspace scanner test` / `npm run test:scanner` — exited `0` (23/23 tests passed).
- `npx hardhat test` — exited `0` (2/2 `Counter` tests passed).
- `npm --workspace web run build` — exited `0` (all static pages and `/api/scan`, `/api/repo` compiled).
**Problems and how they were resolved:** Fixed `Map` iteration in `scanner/src/scoring.ts` (`.forEach`) for Next.js transpilation, added `extensionAlias` in `web/next.config.mjs`, replaced removed `lucide-react` `Github` icon with inline SVG `GithubIcon`, and escaped JSX braces in `PqcDocsView.tsx`.
**Deviations from the instructions:** none.
**Human decisions and corrections I received:** Instructed not to modify `contracts/`, `ignition/`, `test/`, `scripts/window.ts`, or `hardhat.config.ts` during the scaffold merge and web build; requested a full dark-first UI redesign inspired by Linear/Vercel/Raycast.
**Not verified / uncertain:** Live GitHub repo scans against external repos requiring `GITHUB_TOKEN`.
**Files I did not touch on purpose:** `contracts/Counter.sol`, `ignition/modules/Counter.ts`, `test/Counter.ts`, `scripts/window.ts`, `hardhat.config.ts`, and `.env`. Confirmed `.env` was not read or printed.

### Agent entry: Google Antigravity, Gemini 4 Hydrogen, 2026-11-29 23:40
**Task given:** Review the project (UI, structure, performance), implement identified optimizations and UI polish, rename the project to `qorescan`, add `ScanRegistry` contract/tests/Ignition module without touching `Counter` or config files, and create `AI_USAGE.md` without modifying any other file or reading `.env`.
**What I did:**
- **Performance & UI polish (Nov 27):** Replaced repeated regex line-counting in `scanner/src/engine.ts` with `buildLineOffsets` + binary-search `findLineNumber` (reducing a 171.5 KB / 7,000-finding benchmark from 973.03 ms to 66.16 ms); added `AbortSignal.timeout` to `web/app/api/repo/route.ts` and file/size caps to `web/app/api/scan/route.ts`; updated `web/components/rules/RulesCatalog.tsx` to import rules directly from `scanner`; added `Ctrl/Cmd + Enter` scan shortcut (`CodeInput.tsx`, `ScanWorkspace.tsx`), skipped-file warnings (`FileUploader.tsx`), `localStorage` audit history (`web/app/page.tsx`), and `web/.eslintrc.json`.
- **Rename to QoreScan (Nov 27):** Updated `package.json` (`"name": "qorescan"`), `web/app/layout.tsx`, `Sidebar.tsx`, `Topbar.tsx`, `RulesCatalog.tsx`, `GithubInput.tsx`, `SettingsView.tsx`, and `web/app/page.tsx`.
- **Onchain registry (Nov 29):** Created `contracts/ScanRegistry.sol` (Solidity `0.8.28`, MIT), `test/ScanRegistry.ts` (6 `node:test` + `viem` tests), and `ignition/modules/ScanRegistry.ts`.
- **Transparency log (Nov 29):** Created and updated `AI_USAGE.md` at the repository root after reviewing `transcript.jsonl`.
**Commands I ran:**
- `Get-Date -Format "yyyy-MM-dd HH:mm"` — returned `2026-11-29 23:40`.
- `git status --short` — showed modified `package-lock.json`, `package.json`, `scanner/src/engine.ts`, `scanner/src/scoring.ts` and untracked `contracts/ScanRegistry.sol`, `ignition/modules/ScanRegistry.ts`, `test/ScanRegistry.ts`, `web/`.
- `git log -n 3 --oneline` — returned `292043d Scaffold + scanner core`.
- `npm run test:scanner` — exited `0`, `Tests  23 passed (23)` in `tests/scanner.test.ts` (108ms).
- `npx hardhat test` — exited `0`, `8 passing (8 nodejs)` (`Counter`: 2, `ScanRegistry`: 6).
- `npm --workspace web run build` (Nov 27, after `qorescan` rename) — exited `0`.
**Problems and how they were resolved:** `npm --workspace web run lint` failed because `eslint` is not installed in `web/package.json` (documented as unverified/not installed; `web/.eslintrc.json` was added).
**Deviations from the instructions:** none.
**Human decisions and corrections I received:** Confirmed tool models (`Sonnet 5.5 Medium` for Claude, `Gemini 4 Neon` for Gemini chat, `Gemini 4 Hydrogen` for Google Antigravity, and ChatGPT for partial UI prompting); established `qorescan` as the project name; instructed to review the full conversation transcript for `AI_USAGE.md` without modifying any other file or reading `.env`.
**Not verified / uncertain:** Live deployment to `qorechainTestnet` (not executed), `npm --workspace web run lint` (`eslint` package not installed), and the exact ChatGPT model version (`[TO BE CONFIRMED BY JOSEPH]`).
**Files I did not touch on purpose:** `contracts/Counter.sol`, `ignition/modules/Counter.ts`, `test/Counter.ts`, `scripts/window.ts`, `hardhat.config.ts`, and `.env` (and in the `AI_USAGE.md` step, all other repo files). Confirmed `.env` was not read or printed.
<!-- AGENT-LOG-END -->

## Human contribution (edited by Joseph only)

- [TO BE FILLED BY JOSEPH] Decisions I made.
- [TO BE FILLED BY JOSEPH] Setup done by hand (wallet, key registration, EVM window, faucet, deployment).
- [TO BE FILLED BY JOSEPH] Reviews and testing I did.
- [TO BE FILLED BY JOSEPH] Things I fixed or changed myself.

## Verification

Verified on 2026-11-29:
- `npm run test:scanner` (`vitest run`): `Test Files  1 passed (1)`, `Tests  23 passed (23)`.
- `npx hardhat test`: `8 passing (8 nodejs)` (`Counter`: 2 passing, `ScanRegistry`: 6 passing).

## Known limitations

- Detection relies on pattern/regex matching (`scanner/src/rules/*.ts`) after stripping comments; false positives and false negatives are possible.
- Static analysis only; this tool is not a formal cryptographic or security audit.
- Audit history in `web/` is stored client-side in `localStorage` rather than a backend database.
- Unauthenticated GitHub repository scans in `web/app/api/repo/route.ts` are subject to GitHub REST API rate limits and capped at 200 files / 200 KB per file.

## Codex implementation session � 2 December 2026

The owner authorised a broad improvement of functionality, interface and product direction. An OpenAI Codex agent implemented the evidence-focused migration workflow, browser-worker analysis, coverage and alias improvements, bounded commit-pinned repository scans, canonical report hashing, SARIF/CLI exports, baseline comparison, opt-in history, portable receipt pointers, QoreX integration, owner-bound PQC registry, tests and submission documentation.

The interface was rebuilt locally in the existing Next.js repository using the Sites skill's local design guidance. No hosted Site was created or published. Official QoreChain and version-matched Next.js documentation informed wallet/provider and framework integration. Cryptography uses the official QoreChain SDK; no new signature scheme was invented.

Automated verification completed in this session: 34 scanner/evidence/repository tests, 15 contract/real-SDK-crypto tests, TypeScript checks for all workspaces, production builds, real Chrome desktop/mobile smoke checks, CLI evidence/SARIF/exit-code checks, HTTP input/error/header checks, and a real public GitHub scan of 15 files with independently recomputed digest. Browser wallet receipts are fixtures; simulated precompile policy tests are clearly labelled mocks. Actual ML-DSA-87 signing and verification was tested separately with the SDK.

The existing root .env was loaded locally by the original authorization helper and the read-only readiness script; its deployer is a zero-key placeholder. No secret was printed, replaced, created, committed or sent to a web service. No wallet approval, live deployment, funded testnet transaction or two-stage QCAI audit was completed by this session. The owner must supply and verify those real artifacts before claiming them.

Critical test-runner and WebSocket advisories were addressed. The remaining upstream Zod 3 advisory is recorded in docs/STATUS.md. Human review, testnet approvals, final video, registration details and submission remain the owner's responsibilities. The existing human-only contribution section above was left unchanged.
