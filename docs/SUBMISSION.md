# Submission handoff

QoreScan targets **Quantum Pass** as a PQC checker. The category calls for a project based on `create-qorechain-dapp`, a QoreX connection, a Diana testnet deployment, and a completed hybrid-signed transaction. The deadline is **3 December 2026 at 00:59 Lagos time** (2 December at 23:59 UTC). [Official rules](https://build.qorechain.io/rules) · [Category requirements](https://build.qorechain.io/prizes).

## Project evidence

| Item | What to submit |
| --- | --- |
| Source | The [public GitHub repository](https://github.com/T-kesh/my-qorechain-dapp) with the audited release pushed to its default branch. |
| README and licence | The repository includes reproduction instructions, starter/library credits and an MIT licence. |
| Featured image | [Featured PNG](../web/public/featured.png), 1200 × 630. |
| Testnet deployment | The public `ScanRegistry` contract address and successful deployment transaction on Diana, chain ID 9800. |
| Hybrid transaction | The QoreX Diana address and confirmed hybrid receipt hash. Include the matching evidence JSON or its fingerprint so a judge can verify it. |
| Video | A public link to a walkthrough of up to three minutes. Use the [demo script](DEMO.md). |
| Registration and entry | Each team member connects GitHub, X and their QoreX testnet address. Submit the completed project form under Quantum Pass if eligible. |

If applying for Best AI-Native Build, select it on the project form and review the human contribution section of [AI_USAGE.md](../AI_USAGE.md). A hosted app link can make the demo easier to try. The repository scan needs a Node-compatible Next.js host.

## Complete the chain evidence

1. **Deploy.** Use a funded Diana testnet account. Set its test-only mnemonic in the ignored root `.env` using `.env.example`. Run `npm run window -- register`, `npm run window -- open`, then `npm run deploy:testnet`. Allow the window transaction to confirm before deploying. Copy the `ScanRegistry` address and deployment hash from the output or explorer. [QoreChain deployment workshop](https://docs.qorechain.io/build-before-qday/workshop-1/) · [Diana faucet](https://dashboard.qorechain.io/faucet).
2. **Anchor.** Use a funded QoreX wallet on Diana. In QoreScan, inspect the bundled Solidity sample, open **Verify evidence**, and select **Anchor fingerprint**. Approve the native self-transfer in QoreX. Copy the transaction hash.
3. **Verify and record.** After indexing, select **Verify receipt**. Confirm the matching fingerprint and Diana validator verification message, then export the evidence JSON with its transaction pointer. Show these steps in the video and attach the public address and hash to the project entry. [QoreX dApp guide](https://docs.qorechain.io/qorex/dapp-integration/).

For the advanced track, also collect a real `PqcReportRegistry` attestation sent under a scoped EVM window and the required two-stage QCAI audit. See the [technical audit](AUDIT.md) for completed checks and what remains unverified.
