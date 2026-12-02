# Submission handoff

This file distinguishes implemented code from externally verified submission evidence. Do not mark a step complete without a real result.

## Category fit

Quantum Pass explicitly lists a PQC checker among its examples and requires QoreX connection, testnet deployment and a hybrid-signed transaction. This app provides a supported QoreX native receipt flow plus an optional deployable EVM registry. Record the real on-chain evidence before submitting.

Post-Quantum dApp additionally lists scoped EVM windows, pqcVerify, a two-stage QCAI audit and tests. The owner-scoped PQC registry and CLI implement contract-level verification, but a completed QCAI audit and live deployment cannot be inferred from source or unit tests. Do not claim that track's requirements are met without those artifacts.

Verify current rules at https://build.qorechain.io/rules and https://build.qorechain.io/prizes. Published deadline: 2 December 2026, 23:59 UTC (3 December, 00:59 Africa/Lagos).

## Evidence to add

- Public GitHub repository URL, with final milestone commits pushed.
- Registration complete for each member: GitHub, X, QoreX testnet address; correct category/team size.
- Featured image: `web/public/featured.png` (1200 × 630). The editable artwork is `web/public/featured.svg`.
- Demo video URL, maximum 3 minutes; use `docs/DEMO.md`.
- A hosted app URL, if available. Run `npm run build:web` and deploy the `web` workspace to a Node-compatible Next.js host. GitHub scanning needs server functions; a static-only host cannot run that route.
- Native receipt: real testnet transaction hash, submitter `qor1…`, report JSON and matching fingerprint.
- ScanRegistry: actual testnet deployment address and transaction, if deployed.
- PqcReportRegistry: actual deployment, real accepted ML-DSA attestation and its transaction, if demonstrating the advanced flow.
- Test/build output and limitations from the implementation handoff.
- If using the AI-native award: `AI_USAGE.md` is tracked and the AI-native option selected on the form.
- MIT licence, starter/library credits, README and threat model are included in this repository.

Do not publish local keys, seed phrases, PQC recovery codes or reports containing sensitive snippets. No live wallet approval or hackathon submission is automated by the codebase.
