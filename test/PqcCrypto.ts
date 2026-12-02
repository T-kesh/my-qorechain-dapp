import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { generatePqcKeypair, pqcSign, pqcVerify } from "@qorechain/sdk";
import { encodeAbiParameters, hexToBytes } from "viem";

describe("Real ML-DSA-87 report signatures (SDK, no mocked crypto)", () => {
  it("accepts the exact domain and rejects changed report, chain, key, and signature", () => {
    const key = generatePqcKeypair(new Uint8Array(32).fill(7));
    const other = generatePqcKeypair(new Uint8Array(32).fill(8));
    const message = (chain: bigint, digest: string) =>
      hexToBytes(
        encodeAbiParameters(
          [{ type: "string" }, { type: "uint256" }, { type: "string" }],
          ["QoreScanAttestation:v1", chain, digest],
        ),
      );
    const bytes = message(9800n, "original");
    const signature = pqcSign(key.secretKey, bytes);
    assert.equal(signature.length, 4627);
    assert.equal(key.publicKey.length, 2592);
    assert.equal(pqcVerify(key.publicKey, bytes, signature), true);
    assert.equal(
      pqcVerify(key.publicKey, message(9801n, "original"), signature),
      false,
    );
    assert.equal(
      pqcVerify(key.publicKey, message(9800n, "altered"), signature),
      false,
    );
    assert.equal(pqcVerify(other.publicKey, bytes, signature), false);
    const tampered = signature.slice();
    tampered[32] ^= 1;
    assert.equal(pqcVerify(key.publicKey, bytes, tampered), false);
  });
});
