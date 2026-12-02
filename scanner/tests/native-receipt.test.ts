import { describe, expect, it } from "vitest";
import { inspectNativeReceipt } from "../../web/lib/native-receipt.js";

const hash = "A".repeat(64);
const digest = "0x" + "f".repeat(64);
const sender = "qor1example";
function receipt() {
  return {
    tx_response: {
      txhash: hash,
      height: "123",
      code: 0,
      events: [
        {
          type: "pqc_hybrid_verify",
          attributes: [
            { key: "address", value: sender },
            { key: "algorithm_id", value: "dilithium5" },
            { key: "status", value: "verified" },
          ],
        },
      ],
    },
    tx: {
      signatures: [btoa("a".repeat(64))],
      body: {
        memo: "qorescan/evidence/v1:" + digest,
        messages: [
          {
            "@type": "/cosmos.bank.v1beta1.MsgSend",
            from_address: sender,
            to_address: sender,
            amount: [{ denom: "uqor", amount: "1" }],
          },
        ],
        extension_options: [
          {
            "@type": "/qorechain.pqc.v1.PQCHybridSignature",
            pqc_signature: btoa("a".repeat(4627)),
          },
        ],
      },
    },
  };
}

describe("Diana receipt verification", () => {
  it("checks the digest and the validator's hybrid verification for the same sender", () => {
    expect(
      inspectNativeReceipt(receipt(), digest, hash.toLowerCase()),
    ).toMatchObject({
      sender,
      height: "123",
      hybridVerified: true,
    });
  });

  it("keeps an indexed receipt separate from the validator proof", () => {
    const wrongSigner = receipt();
    wrongSigner.tx_response.events[0].attributes[0].value = "qor1different";
    expect(inspectNativeReceipt(wrongSigner, digest, hash).hybridVerified).toBe(
      false,
    );

    const absentSignature = receipt();
    absentSignature.tx.body.extension_options = [];
    expect(
      inspectNativeReceipt(absentSignature, digest, hash).hybridVerified,
    ).toBe(false);
  });

  it("refuses a different transaction, report digest, or transfer amount", () => {
    expect(() =>
      inspectNativeReceipt(receipt(), digest, "B".repeat(64)),
    ).toThrow(/successful receipt/);
    expect(() =>
      inspectNativeReceipt(receipt(), "0x" + "e".repeat(64), hash),
    ).toThrow(/successful receipt/);
    const wrongTransfer = receipt();
    wrongTransfer.tx.body.messages[0].amount[0].amount = "2";
    expect(() => inspectNativeReceipt(wrongTransfer, digest, hash)).toThrow(
      /self-transfer/,
    );
  });
});
