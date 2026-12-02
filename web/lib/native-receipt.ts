const MEMO_PREFIX = "qorescan/evidence/v1:";
const REST = "https://api-testnet.qore.host";

type NativeTx = {
  tx_response?: {
    txhash?: string;
    code?: number | string;
    height?: string;
    timestamp?: string;
    events?: { type: string; attributes?: { key: string; value: string }[] }[];
  };
  tx?: {
    signatures?: string[];
    body?: {
      memo?: string;
      messages?: Record<string, unknown>[];
      extension_options?: { "@type": string; pqc_signature?: string }[];
    };
  };
};

function decodedLength(value: unknown) {
  if (typeof value !== "string") return 0;
  try {
    return atob(value).length;
  } catch {
    return 0;
  }
}

export function inspectNativeReceipt(
  data: NativeTx,
  digest: string,
  txHash: string,
) {
  const response = data.tx_response;
  const body = data.tx?.body;
  if (
    response?.txhash?.toUpperCase() !== txHash.toUpperCase() ||
    (response?.code !== 0 && response?.code !== "0") ||
    body?.memo !== MEMO_PREFIX + digest
  ) {
    throw new Error(
      "The transaction does not contain a successful receipt for this report digest.",
    );
  }
  const messages = body.messages;
  const transfer =
    Array.isArray(messages) && messages.length === 1 ? messages[0] : undefined;
  const sender = transfer?.from_address;
  const amount = transfer?.amount;
  if (
    transfer?.["@type"] !== "/cosmos.bank.v1beta1.MsgSend" ||
    typeof sender !== "string" ||
    !sender.startsWith("qor1") ||
    transfer.to_address !== sender ||
    !Array.isArray(amount) ||
    amount.length !== 1 ||
    amount[0]?.denom !== "uqor" ||
    amount[0]?.amount !== "1"
  ) {
    throw new Error("The receipt does not contain the expected self-transfer.");
  }

  const events = response.events;
  const options = body.extension_options;
  const signatures = data.tx?.signatures;
  const verifiedEvent =
    Array.isArray(events) &&
    events.some((event) => {
      if (
        event?.type !== "pqc_hybrid_verify" ||
        !Array.isArray(event.attributes)
      )
        return false;
      const attributes = new Map(
        event.attributes.map(({ key, value }) => [key, value]),
      );
      return (
        attributes.get("status") === "verified" &&
        attributes.get("algorithm_id") === "dilithium5" &&
        attributes.get("address") === sender
      );
    });
  const hybridExtension =
    Array.isArray(options) &&
    options.some(
      (option) =>
        option?.["@type"] === "/qorechain.pqc.v1.PQCHybridSignature" &&
        decodedLength(option.pqc_signature) === 4627,
    );
  return {
    sender,
    height: String(response.height),
    timestamp: String(response.timestamp),
    hybridVerified:
      verifiedEvent &&
      hybridExtension &&
      Array.isArray(signatures) &&
      signatures.length === 1 &&
      decodedLength(signatures[0]) === 64,
  };
}

export async function verifyNative(digest: string, txHash: string) {
  if (!/^0x[0-9a-f]{64}$/.test(digest) || !/^[0-9a-fA-F]{64}$/.test(txHash)) {
    throw new Error("Enter a 64-character native transaction hash.");
  }
  const response = await fetch(
    `${REST}/cosmos/tx/v1beta1/txs/${txHash.toUpperCase()}`,
    {
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    },
  );
  if (response.status === 404) {
    throw new Error(
      "Transaction not found on QoreChain testnet yet. Wait for indexing and retry.",
    );
  }
  if (!response.ok)
    throw new Error(
      "The QoreChain testnet could not return the receipt. Try again.",
    );
  return inspectNativeReceipt(await response.json(), digest, txHash);
}
