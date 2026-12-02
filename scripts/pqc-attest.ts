import { readFile } from "node:fs/promises";
import {
  createPublicClient,
  createWalletClient,
  defineChain,
  http,
  hexToBytes,
  toHex,
  isAddress,
  parseAbi,
  type Hex,
} from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { qorechainTestnet } from "@qorechain/evm";
import {
  deriveUnifiedAccount,
  unifiedAccountFromSeed,
  pqcSign,
} from "@qorechain/sdk";
import { verifyBundle } from "../scanner/src/report.js";

// Uses the existing testnet account locally; never serves or prints secret keys.
try {
  process.loadEnvFile();
} catch {}
const abi = parseAbi([
  "function messageFor(address owner, bytes32 reportHash, uint256 deadline) view returns (bytes)",
  "function attest(address owner, bytes32 reportHash, uint256 deadline, bytes signature)",
]);
// Copy the SDK's network facts rather than coupling client types to whichever
// viem version the SDK was built against.
const chain = defineChain({
  id: qorechainTestnet.id,
  name: qorechainTestnet.name,
  nativeCurrency: { ...qorechainTestnet.nativeCurrency },
  rpcUrls: { default: { http: [...qorechainTestnet.rpcUrls.default.http] } },
});
async function main() {
  const [file, registry] = process.argv.slice(2);
  if (!file || !registry || !isAddress(registry))
    throw new Error(
      "Usage: npm run attest:pqc -- evidence.json 0xPqcReportRegistry",
    );
  const bundle = await verifyBundle(JSON.parse(await readFile(file, "utf8")));
  const mnemonic = process.env.QORE_MNEMONIC?.trim();
  const privateKey = process.env.PRIVATE_KEY?.trim();
  const recoveryCode = process.env.QORE_PQC_RECOVERY_CODE?.trim();
  const account = await (mnemonic
    ? deriveUnifiedAccount(mnemonic, 0)
    : privateKey && /^0x[0-9a-f]{64}$/i.test(privateKey) && recoveryCode
      ? unifiedAccountFromSeed(hexToBytes(privateKey as Hex), { recoveryCode })
      : undefined);
  if (!account)
    throw new Error(
      "Set QORE_MNEMONIC, or PRIVATE_KEY plus QORE_PQC_RECOVERY_CODE in the local .env. Use a funded testnet account with a proven PQC key and a live EVM window.",
    );
  const client = createPublicClient({
    chain,
    transport: http(undefined, { timeout: 15000 }),
  });
  const deadline = BigInt(Math.floor(Date.now() / 1000) + 600);
  const message = await client.readContract({
    address: registry,
    abi,
    functionName: "messageFor",
    args: [account.evm as Hex, bundle.digest as Hex, deadline],
  });
  const signature = pqcSign(account.pqc.secretKey, hexToBytes(message));
  const signer = privateKeyToAccount(account.privateKey as Hex);
  const { request } = await client.simulateContract({
    address: registry,
    abi,
    functionName: "attest",
    args: [
      account.evm as Hex,
      bundle.digest as Hex,
      deadline,
      toHex(signature),
    ],
    account: signer,
  });
  const wallet = createWalletClient({
    chain,
    transport: http(),
    account: signer,
  });
  const hash = await wallet.writeContract(request);
  const receipt = await client.waitForTransactionReceipt({ hash });
  if (receipt.status !== "success")
    throw new Error("PQC attestation reverted.");
  console.log(
    JSON.stringify(
      {
        reportDigest: bundle.digest,
        owner: account.evm,
        registry,
        chainId: 9800,
        transactionHash: hash,
        block: receipt.blockNumber.toString(),
      },
      null,
      2,
    ),
  );
}
main().catch((error) => {
  console.error(error instanceof Error ? error.message : "Attestation failed");
  process.exitCode = 1;
});
