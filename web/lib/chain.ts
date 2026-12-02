import {
  createPublicClient,
  createWalletClient,
  custom,
  defineChain,
  http,
  isAddress,
  type Address,
  type EIP1193Provider,
  type Hex,
} from "viem";
import { qorechainTestnet } from "@qorechain/evm";
import { MsgSend } from "cosmjs-types/cosmos/bank/v1beta1/tx";
import type { EvidenceBundle } from "../../scanner/src/report";

export const REST = "https://api-testnet.qore.host";
export const EXPLORER = "https://explorer-testnet.qorechain.io";
const chain = defineChain({
  id: qorechainTestnet.id,
  name: qorechainTestnet.name,
  nativeCurrency: { ...qorechainTestnet.nativeCurrency },
  rpcUrls: { default: { http: [...qorechainTestnet.rpcUrls.default.http] } },
});
export const REGISTRY_ABI = [
  {
    type: "function",
    name: "anchor",
    stateMutability: "nonpayable",
    inputs: [
      { name: "reportHash", type: "bytes32" },
      { name: "ref", type: "string" },
    ],
    outputs: [],
  },
  {
    type: "function",
    name: "verify",
    stateMutability: "view",
    inputs: [{ name: "reportHash", type: "bytes32" }],
    outputs: [
      { name: "exists", type: "bool" },
      { name: "owner", type: "address" },
      { name: "timestamp", type: "uint64" },
      { name: "ref", type: "string" },
    ],
  },
] as const;
type Native = {
  enable: (chainId: string) => Promise<void>;
  getKey: (chainId: string) => Promise<{ bech32Address: string }>;
  capabilities?: string[];
  signAndBroadcast?: (request: {
    chainId: string;
    messages: { typeUrl: string; value: Uint8Array }[];
    memo: string;
    gasLimit: number;
  }) => Promise<{ txHash: string; code: number; shield?: string }>;
};
type QoreWindow = Window & {
  qorex?: { evm?: EIP1193Provider; native?: Native };
};
export function nativeProvider(): Native {
  const native = (window as QoreWindow).qorex?.native;
  if (!native)
    throw new Error(
      "Open this app in QoreX or install the QoreX extension, then select QoreChain testnet.",
    );
  return native;
}
export async function discoverEvm(): Promise<EIP1193Provider> {
  const direct = (window as QoreWindow).qorex?.evm;
  if (direct) return direct;
  return new Promise((resolve, reject) => {
    const listener = (event: Event) => {
      const detail = (
        event as CustomEvent<{
          info: { rdns: string };
          provider: EIP1193Provider;
        }>
      ).detail;
      if (detail?.info?.rdns === "network.qore.qorex") {
        clearTimeout(timer);
        window.removeEventListener("eip6963:announceProvider", listener);
        resolve(detail.provider);
      }
    };
    const timer = setTimeout(() => {
      window.removeEventListener("eip6963:announceProvider", listener);
      reject(
        new Error(
          "QoreX EVM provider not found. Install QoreX or use its dApp browser.",
        ),
      );
    }, 800);
    window.addEventListener("eip6963:announceProvider", listener);
    window.dispatchEvent(new Event("eip6963:requestProvider"));
  });
}
export async function connectNative() {
  const native = nativeProvider();
  await native.enable("qorechain-diana");
  const key = await native.getKey("qorechain-diana");
  if (!/^qor1[a-z0-9]+$/.test(key.bech32Address))
    throw new Error("The wallet returned an invalid QoreChain address.");
  return key.bech32Address;
}
export async function anchorNative(bundle: EvidenceBundle) {
  const native = nativeProvider();
  if (typeof native.signAndBroadcast !== "function")
    throw new Error(
      "Update QoreX to a version supporting hybrid signAndBroadcast.",
    );
  const sender = await connectNative();
  // A one-uqor self-transfer gives the memo an independently retrievable native
  // receipt. Source, snippets, score, and repository name never enter the chain.
  const memo = `qorescan/evidence/v1:${bundle.digest}`;
  const result = await native.signAndBroadcast({
    chainId: "qorechain-diana",
    messages: [
      {
        typeUrl: "/cosmos.bank.v1beta1.MsgSend",
        value: MsgSend.encode({
          fromAddress: sender,
          toAddress: sender,
          amount: [{ denom: "uqor", amount: "1" }],
        }).finish(),
      },
    ],
    memo,
    gasLimit: 800000,
  });
  if (result.code !== 0)
    throw new Error(`The chain rejected the receipt (code ${result.code}).`);
  if (!/^[0-9a-fA-F]{64}$/.test(result.txHash))
    throw new Error("Wallet did not return a valid transaction hash.");
  if (result.shield !== "shielded")
    throw new Error(
      `Wallet returned ${result.shield || "unknown"} protection for transaction ${result.txHash}. It is not a confirmed hybrid proof; inspect it before relying on it.`,
    );
  return { txHash: result.txHash, sender, shield: result.shield };
}
export async function verifyNative(digest: string, txHash: string) {
  if (!/^0x[0-9a-f]{64}$/.test(digest) || !/^[0-9a-fA-F]{64}$/.test(txHash))
    throw new Error("Enter a 64-character native transaction hash.");
  const res = await fetch(`${REST}/cosmos/tx/v1beta1/txs/${txHash}`, {
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok)
    throw new Error(
      "Transaction not found on QoreChain testnet yet. Wait for indexing and retry.",
    );
  const data = await res.json();
  if (
    Number(data.tx_response?.code) !== 0 ||
    data.tx?.body?.memo !== `qorescan/evidence/v1:${digest}`
  )
    throw new Error(
      "The transaction does not contain a successful receipt for this report digest.",
    );
  const message = data.tx.body.messages?.find(
    (m: Record<string, unknown>) =>
      m["@type"] === "/cosmos.bank.v1beta1.MsgSend" &&
      typeof m.from_address === "string" &&
      m.from_address.startsWith("qor1") &&
      m.from_address === m.to_address &&
      Array.isArray(m.amount) &&
      m.amount.length === 1 &&
      m.amount[0]?.denom === "uqor" &&
      m.amount[0]?.amount === "1",
  );
  if (!message)
    throw new Error("The receipt does not contain the expected self-transfer.");
  return {
    sender: String(message.from_address),
    height: String(data.tx_response.height),
    timestamp: String(data.tx_response.timestamp),
  };
}
const publicClient = () =>
  createPublicClient({
    chain,
    transport: http(undefined, { timeout: 15000, retryCount: 1 }),
  });
export async function registryStatus(registry: string, digest: string) {
  if (!isAddress(registry) || /^0x0{40}$/i.test(registry))
    throw new Error("Configure a deployed testnet ScanRegistry address.");
  if (!/^0x[0-9a-f]{64}$/.test(digest))
    throw new Error("Invalid report digest.");
  const client = publicClient();
  if (!(await client.getCode({ address: registry })))
    throw new Error("No contract exists at this address on QoreChain testnet.");
  const [exists, owner, timestamp, ref] = await client.readContract({
    address: registry,
    abi: REGISTRY_ABI,
    functionName: "verify",
    args: [digest as Hex],
  });
  return { exists, owner, timestamp: Number(timestamp), ref };
}
export async function anchorRegistry(registry: string, bundle: EvidenceBundle) {
  const existing = await registryStatus(registry, bundle.digest);
  if (existing.exists) return { existing: true, txHash: undefined };
  const provider = await discoverEvm();
  const chainId = await provider.request({ method: "eth_chainId" });
  if (Number(chainId) !== 9800)
    throw new Error(
      "Select QoreChain testnet (9800) inside QoreX and reconnect.",
    );
  const accounts = await provider.request({ method: "eth_requestAccounts" });
  const account = accounts[0] as Address | undefined;
  if (!account)
    throw new Error(
      "No EVM account selected. QoreX needs a unified coin-60 account for this action.",
    );
  const client = publicClient();
  const { request } = await client.simulateContract({
    address: registry as Address,
    abi: REGISTRY_ABI,
    functionName: "anchor",
    args: [bundle.digest as Hex, "qorescan/evidence/v1"],
    account,
  });
  const wallet = createWalletClient({ chain, transport: custom(provider) });
  const txHash = await wallet.writeContract(request);
  const receipt = await client.waitForTransactionReceipt({
    hash: txHash,
    timeout: 120000,
  });
  if (receipt.status !== "success")
    throw new Error("Registry transaction reverted.");
  return { existing: false, txHash };
}
