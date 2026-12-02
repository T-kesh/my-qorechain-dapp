import { createPublicClient, formatEther, http } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { deriveUnifiedAccount, fetchPqcStatus } from "@qorechain/sdk";
import { evmWindowStatus, toQorAddress } from "@qorechain/evm/window";
try {
  process.loadEnvFile();
} catch {}
async function main() {
  const mnemonic = process.env.QORE_MNEMONIC?.trim();
  const key = process.env.PRIVATE_KEY?.trim();
  if (!mnemonic && (!key || /^0x0+$/i.test(key))) {
    console.log(
      JSON.stringify(
        {
          ready: false,
          reason:
            "The deployer key is missing or a zero-key placeholder. Configure a funded testnet account, or use QoreX for native receipts.",
        },
        null,
        2,
      ),
    );
    return;
  }
  const address = mnemonic
    ? ((await deriveUnifiedAccount(mnemonic, 0)).evm as `0x${string}`)
    : key && /^0x[0-9a-f]{64}$/i.test(key)
      ? privateKeyToAccount(key as `0x${string}`).address
      : undefined;
  if (!address) {
    console.log(
      JSON.stringify(
        {
          ready: false,
          reason:
            "No valid testnet deployer configured. Browser-only scanning needs no deployer.",
        },
        null,
        2,
      ),
    );
    return;
  }
  const client = createPublicClient({
    transport: http("https://evm-testnet.qore.host", {
      timeout: 12000,
      retryCount: 0,
    }),
  });
  const boundedFetch = (url: string) =>
    fetch(url, { signal: AbortSignal.timeout(12000) });
  const [chainId, balance, pqc, window] = await Promise.all([
    client.getChainId(),
    client.getBalance({ address }),
    fetchPqcStatus({
      rest: "https://api-testnet.qore.host",
      address: toQorAddress(address),
      fetch: boundedFetch,
    }),
    evmWindowStatus({
      rest: "https://api-testnet.qore.host",
      address,
      fetch: boundedFetch,
    }),
  ]);
  const hasPqcSecret = !!(
    mnemonic || process.env.QORE_PQC_RECOVERY_CODE?.trim()
  );
  console.log(
    JSON.stringify(
      {
        address,
        nativeAddress: toQorAddress(address),
        chainId,
        balanceQor: formatEther(balance),
        pqcRegistered: pqc.registered,
        evmWindowLive: window.live,
        localPqcSecretConfigured: hasPqcSecret,
        ready:
          chainId === 9800 &&
          balance > 0n &&
          pqc.registered &&
          window.live &&
          hasPqcSecret,
        note: "Read-only readiness check. A configured secret must still match the registered key; run npm run window -- status to compare.",
      },
      null,
      2,
    ),
  );
}
main().catch((error) => {
  console.error(
    error instanceof Error ? error.message : "Testnet readiness failed.",
  );
  process.exitCode = 1;
});
