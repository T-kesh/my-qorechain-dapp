import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { network } from "hardhat";
import { getAddress, keccak256, toHex, zeroAddress, zeroHash } from "viem";

describe("ScanRegistry", async () => {
  // Runs on Hardhat's simulated network; no QoreChain endpoint is needed.
  const { viem } = await network.create();
  const publicClient = await viem.getPublicClient();
  const [walletClient] = await viem.getWalletClients();

  it("anchors a report hash and verifies it", async () => {
    const registry = await viem.deployContract("ScanRegistry");
    const reportHash = keccak256(toHex("qorescan-report-1"));
    const ref = "ipfs://bafybeigdyrzt5sfp7udm7hu76uh7y26nf3efuylqabf3oclgtqy55fbzdi";

    const hash = await registry.write.anchor([reportHash, ref]);
    const receipt = await publicClient.waitForTransactionReceipt({ hash });
    const block = await publicClient.getBlock({ blockNumber: receipt.blockNumber });

    const [exists, owner, timestamp, storedRef] = await registry.read.verify([reportHash]) as readonly [boolean, `0x${string}`, bigint, string];
    assert.equal(exists, true);
    assert.equal(getAddress(owner), getAddress(walletClient.account.address));
    assert.equal(timestamp, block.timestamp);
    assert.equal(storedRef, ref);
  });

  it("emits ReportAnchored with expected arguments", async () => {
    const registry = await viem.deployContract("ScanRegistry");
    const reportHash = keccak256(toHex("qorescan-report-event"));
    const ref = "https://example.com/audit/123";

    const txPromise = registry.write.anchor([reportHash, ref]);
    const txHash = await txPromise;
    const receipt = await publicClient.waitForTransactionReceipt({ hash: txHash });
    const block = await publicClient.getBlock({ blockNumber: receipt.blockNumber });

    await viem.assertions.emitWithArgs(
      Promise.resolve(txHash),
      registry,
      "ReportAnchored",
      [reportHash, getAddress(walletClient.account.address), ref, block.timestamp]
    );
  });

  it("returns exists=false for an unknown hash", async () => {
    const registry = await viem.deployContract("ScanRegistry");
    const unknownHash = keccak256(toHex("does-not-exist"));

    const [exists, owner, timestamp, ref] = await registry.read.verify([unknownHash]) as readonly [boolean, `0x${string}`, bigint, string];
    assert.equal(exists, false);
    assert.equal(owner, zeroAddress);
    assert.equal(timestamp, 0n);
    assert.equal(ref, "");
  });

  it("reverts with EmptyHash when reportHash is zero", async () => {
    const registry = await viem.deployContract("ScanRegistry");

    await viem.assertions.revertWithCustomError(
      registry.write.anchor([zeroHash, "ref"]),
      registry,
      "EmptyHash"
    );
  });

  it("reverts with AlreadyAnchored when anchoring the same hash twice", async () => {
    const registry = await viem.deployContract("ScanRegistry");
    const reportHash = keccak256(toHex("duplicate-report"));

    await registry.write.anchor([reportHash, "first"]);

    await viem.assertions.revertWithCustomError(
      registry.write.anchor([reportHash, "second"]),
      registry,
      "AlreadyAnchored"
    );
  });

  it("reverts with RefTooLong when ref exceeds 200 bytes", async () => {
    const registry = await viem.deployContract("ScanRegistry");
    const reportHash = keccak256(toHex("long-ref-report"));
    const longRef = "a".repeat(201);

    await viem.assertions.revertWithCustomError(
      registry.write.anchor([reportHash, longRef]),
      registry,
      "RefTooLong"
    );
  });
});
