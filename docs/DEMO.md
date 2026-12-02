# Three-minute recording script

Prepare: `npm ci`, build/test checks, `npm run dev`. For the chain segment, install/unlock QoreX, select Diana testnet and fund a fresh testnet account. Never record seed phrases, recovery codes or `.env`.

**0:00–0:20 — The problem.** “Developers need to know where classical cryptography protects their application, what to migrate, and how to demonstrate what changed. QoreScan makes that workflow checkable.”

**0:20–0:55 — Inspect.** Open the Solidity sample, click Inspect code, and select the ECDSA observation. Show the source line, migration direction and analysis coverage. Mention that paste/upload analysis is in a browser worker. Show the Rust/TypeScript language selector without spending the video running every sample.

**0:55–1:25 — Plan and compare.** Open Migration plan, show acceptance criteria, then run Try migration demo. Show removed versus unchanged patterns. Say explicitly: “This is an illustrative redesign, not an automatic patch or a security certificate.”

**1:25–1:50 — Evidence.** Export evidence JSON and import it in Verify evidence. Explain that the report binds source-file hashes, findings, coverage and engine version. If time permits, alter a score in a copy without changing its digest and show the integrity rejection.

**1:50–2:35 — QoreChain.** Connect QoreX, anchor fingerprint, approve the self-transfer/fee, copy the real transaction hash, and click Verify receipt after indexing. Explain that QoreX signs native transactions with the hybrid classical + ML-DSA-87 scheme and the full report stays off-chain. Do not show a fake receipt if the wallet or network is unavailable; record this segment ahead of time with the actual hash.

**2:35–2:55 — Engineering evidence.** Briefly show the passing checks. Mention the separate PqcReportRegistry: registered possession-proven key, contract/chain/owner/report/nonce/expiry binding, fail-closed precompiles. Call local precompile tests “simulated policy tests”; show a live attestation only if it really exists.

**2:55–3:00 — Close.** “Inspect the risk. Plan the migration. Verify the evidence.” Show the repository and project URL.

Keep a short backup recording showing the local scan/export/import journey. Add real deployment addresses, receipt hashes and the final video URL to the submission. The featured SVG can be exported to PNG with the browser screenshot tooling or another SVG renderer.
