"use client";
import { useState, useEffect } from "react";
import {
  Fingerprint,
  Wallet,
  CheckCircle2,
  ExternalLink,
  Copy,
  ShieldCheck,
  Loader2,
} from "lucide-react";
import type { EvidenceBundle, EvidenceReceipt } from "../../scanner/src/report";
import {
  anchorNative as submitNative,
  anchorRegistry as submitRegistry,
  connectNative,
  registryStatus,
} from "../lib/chain";
import { verifyNative as readNative } from "../lib/native-receipt";

export function EvidencePanel({
  bundle,
  onReceipt,
}: {
  bundle: EvidenceBundle;
  onReceipt: (receipt: EvidenceReceipt) => void;
}) {
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [account, setAccount] = useState("");
  const [tx, setTx] = useState(
    bundle.receipts?.find((r) => r.kind === "native")?.transactionHash || "",
  );
  const [registry, setRegistry] = useState(
    process.env.NEXT_PUBLIC_SCAN_REGISTRY_ADDRESS ||
      bundle.receipts?.find((r) => r.kind === "evm")?.registry ||
      "",
  );
  useEffect(() => {
    setMessage("");
    setError("");
  }, [bundle.digest]);
  useEffect(() => {
    const reset = () => {
      setAccount("");
      setMessage("Wallet changed. Reconnect before signing.");
    };
    window.addEventListener("qorex_keystorechange", reset);
    return () => window.removeEventListener("qorex_keystorechange", reset);
  }, []);
  async function anchorNative(value: EvidenceBundle) {
    const receipt = await submitNative(value);
    onReceipt({
      kind: "native",
      chainId: 9800,
      transactionHash: receipt.txHash,
      owner: receipt.sender,
    });
    return receipt;
  }
  async function verifyNative(digest: string, hash: string) {
    const receipt = await readNative(digest, hash);
    onReceipt({
      kind: "native",
      chainId: 9800,
      transactionHash: hash,
      owner: receipt.sender,
    });
    return receipt;
  }
  async function anchorRegistry(address: string, value: EvidenceBundle) {
    const receipt = await submitRegistry(address, value);
    onReceipt({
      kind: "evm",
      chainId: 9800,
      registry: address,
      ...(receipt.txHash ? { transactionHash: receipt.txHash } : {}),
    });
    return receipt;
  }
  async function action(name: string, task: () => Promise<void>) {
    setBusy(name);
    setError("");
    setMessage("");
    try {
      await task();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Wallet action failed.");
    } finally {
      setBusy("");
    }
  }
  return (
    <section className="panel evidence-panel">
      <div className="section-heading">
        <div className="icon-box">
          <Fingerprint size={22} />
        </div>
        <div>
          <p className="eyebrow">EVIDENCE, INDEPENDENTLY CHECKABLE</p>
          <h2>Give your report a receipt.</h2>
        </div>
        <span className="tag">Testnet only</span>
      </div>
      <p className="muted">
        Your report stays off-chain. Only its SHA-256 fingerprint is published.
        A receipt proves this exact report existed; it does not certify its
        findings.
      </p>
      <div className="digest-row">
        <code>{bundle.digest}</code>
        <button
          className="icon-button"
          aria-label="Copy report fingerprint"
          onClick={() =>
            action("copy", async () => {
              await navigator.clipboard.writeText(bundle.digest);
              setMessage("Fingerprint copied.");
            })
          }
        >
          <Copy size={17} />
        </button>
      </div>
      <div className="chain-options">
        <div>
          <h3>
            <ShieldCheck size={19} /> Native hybrid receipt
          </h3>
          <p className="muted">
            QoreX signs a 1 uqor self-transfer with the report fingerprint in
            its memo. The wallet handles the classical + ML-DSA-87 signatures.
            Review the network fee in QoreX.
          </p>
          <div className="button-row">
            <button
              className="button secondary"
              disabled={!!busy}
              onClick={() =>
                action("connect", async () => setAccount(await connectNative()))
              }
            >
              <Wallet size={17} />
              {account
                ? `${account.slice(0, 10)}…${account.slice(-5)}`
                : "Connect QoreX"}
            </button>
            <button
              className="button primary"
              disabled={!!busy}
              onClick={() =>
                action("anchor", async () => {
                  const result = await anchorNative(bundle);
                  setAccount(result.sender);
                  setTx(result.txHash);
                  setMessage(
                    "QoreX reported a shielded hybrid transaction. Verify its indexed receipt below.",
                  );
                })
              }
            >
              {busy === "anchor" ? (
                <Loader2 className="spin" size={17} />
              ) : (
                <Fingerprint size={17} />
              )}
              Anchor fingerprint
            </button>
          </div>
          <label className="field-label" htmlFor="native-tx">
            Verify a native receipt
          </label>
          <div className="input-action">
            <input
              id="native-tx"
              placeholder="64-character transaction hash"
              value={tx}
              onChange={(e) => setTx(e.target.value.trim())}
            />
            <button
              className="button secondary"
              disabled={!!busy || !tx}
              onClick={() =>
                action("verify", async () => {
                  const receipt = await verifyNative(bundle.digest, tx);
                  setMessage(
                    `Receipt matches this report at block ${receipt.height}, submitted by ${receipt.sender} (${receipt.timestamp}). ${receipt.hybridVerified ? "Diana validators verified the hybrid signature." : "Hybrid signature verification is unavailable for this receipt."}`,
                  );
                })
              }
            >
              Verify receipt
            </button>
          </div>
        </div>
        <details>
          <summary>Optional EVM registry</summary>
          <p className="muted">
            Use a deployed ScanRegistry on chain 9800. QoreX handles EVM
            authorization; if your wallet asks, open a limited window inside
            QoreX. No private keys are requested by this app.
          </p>
          <label className="field-label" htmlFor="registry">
            Registry contract address
          </label>
          <input
            id="registry"
            value={registry}
            onChange={(e) => setRegistry(e.target.value.trim())}
            placeholder="0x… deployed ScanRegistry"
          />
          <div className="button-row">
            <button
              className="button secondary"
              disabled={!!busy || !registry}
              onClick={() =>
                action("registry", async () => {
                  const result = await anchorRegistry(registry, bundle);
                  setMessage(
                    result.existing
                      ? "This fingerprint is already anchored in the registry."
                      : `EVM registry transaction confirmed: ${result.txHash}`,
                  );
                })
              }
            >
              Anchor in registry
            </button>
            <button
              className="button ghost"
              disabled={!!busy || !registry}
              onClick={() =>
                action("read", async () => {
                  const result = await registryStatus(registry, bundle.digest);
                  setMessage(
                    result.exists
                      ? `Registry match: ${result.owner}, ${new Date(result.timestamp * 1000).toLocaleString()}.`
                      : "This report fingerprint has not been anchored at this registry.",
                  );
                })
              }
            >
              Read on-chain proof
            </button>
          </div>
        </details>
      </div>
      {message && (
        <div className="notice success" role="status">
          <CheckCircle2 size={18} />
          <span>{message}</span>
        </div>
      )}
      {error && (
        <div className="notice danger" role="alert">
          {error}
        </div>
      )}
      <a
        className="text-link"
        href="https://docs.qorechain.io/qorex/dapp-integration/"
        target="_blank"
        rel="noreferrer"
      >
        QoreX connection and testnet guide <ExternalLink size={14} />
      </a>
    </section>
  );
}
