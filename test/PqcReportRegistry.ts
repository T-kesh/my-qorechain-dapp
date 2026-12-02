import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { network } from "hardhat";
import {
  getAddress,
  keccak256,
  padHex,
  toHex,
  zeroAddress,
  zeroHash,
  type Hex,
} from "viem";

describe("PqcReportRegistry security boundaries (mocked precompiles)", async () => {
  const connection = await network.create();
  const { viem, provider } = connection;
  const client = await viem.getPublicClient();
  const [wallet, other] = await viem.getWalletClients();
  const verifier = "0x0000000000000000000000000000000000000a01";
  const status = "0x0000000000000000000000000000000000000a02";
  const mock = await viem.deployContract("MockPqcPrecompile");
  const code = await client.getCode({ address: mock.address });
  async function activate() {
    for (const address of [verifier, status])
      await provider.request({
        method: "hardhat_setCode",
        params: [address, code],
      });
  }
  const hash = keccak256(toHex("evidence report"));
  const deadline = 9999999999n;
  const owner = getAddress(wallet.account.address);
  const signature = (message: Hex) =>
    padHex(keccak256(message), { size: 4627, dir: "right" });
  async function message(
    registry: Awaited<ReturnType<typeof deploy>>,
    reportHash = hash,
    who = owner,
    expiry = deadline,
  ) {
    return (await registry.read.messageFor([who, reportHash, expiry])) as Hex;
  }
  async function deploy() {
    return viem.deployContract("PqcReportRegistry");
  }

  it("stores a valid owner-bound proof and increments its nonce", async () => {
    await activate();
    const registry = await deploy();
    const txHash = await registry.write.attest([
      owner,
      hash,
      deadline,
      signature(await message(registry)),
    ]);
    const receipt = await client.waitForTransactionReceipt({ hash: txHash });
    const block = await client.getBlock({ blockNumber: receipt.blockNumber });
    await viem.assertions.emitWithArgs(
      Promise.resolve(txHash),
      registry,
      "ReportAttested",
      [hash, owner, 0n, block.timestamp],
    );
    assert.equal(await registry.read.nonces([owner]), 1n);
    const result = (await registry.read.attestations([
      owner,
      hash,
    ])) as readonly [bigint, bigint];
    assert.ok(result[0] > 0n);
    assert.equal(result[1], 0n);
  });
  it("rejects empty hashes, expired proofs, unproven keys and short signatures", async () => {
    await activate();
    const registry = await deploy();
    await viem.assertions.revertWithCustomError(
      registry.write.attest([owner, zeroHash, deadline, "0x"]),
      registry,
      "EmptyHash",
    );
    await viem.assertions.revertWithCustomError(
      registry.write.attest([owner, hash, 0n, "0x"]),
      registry,
      "Expired",
    );
    await viem.assertions.revertWithCustomError(
      registry.write.attest([
        zeroAddress,
        hash,
        deadline,
        signature(await message(registry)),
      ]),
      registry,
      "KeyNotProven",
    );
    await viem.assertions.revertWithCustomError(
      registry.write.attest([owner, hash, deadline, "0x01"]),
      registry,
      "InvalidSignature",
    );
  });
  it("rejects altered digest, expiry, owner and cross-contract replay", async () => {
    await activate();
    const registry = await deploy();
    const proof = signature(await message(registry));
    const changed = keccak256(toHex("tampered report"));
    await viem.assertions.revertWithCustomError(
      registry.write.attest([owner, changed, deadline, proof]),
      registry,
      "InvalidSignature",
    );
    await viem.assertions.revertWithCustomError(
      registry.write.attest([owner, hash, deadline - 1n, proof]),
      registry,
      "InvalidSignature",
    );
    await viem.assertions.revertWithCustomError(
      registry.write.attest([
        getAddress(other.account.address),
        hash,
        deadline,
        proof,
      ]),
      registry,
      "InvalidSignature",
    );
    const another = await deploy();
    await viem.assertions.revertWithCustomError(
      another.write.attest([owner, hash, deadline, proof]),
      another,
      "InvalidSignature",
    );
  });
  it("allows relaying without letting another owner overwrite the attestation", async () => {
    await activate();
    const registry = await deploy();
    await registry.write.attest(
      [owner, hash, deadline, signature(await message(registry))],
      { account: other.account },
    );
    await viem.assertions.revertWithCustomError(
      registry.write.attest([
        owner,
        hash,
        deadline,
        signature(await message(registry)),
      ]),
      registry,
      "AlreadyAttested",
    );
    const otherOwner = getAddress(other.account.address);
    await registry.write.attest([
      otherOwner,
      hash,
      deadline,
      signature(await message(registry, hash, otherOwner)),
    ]);
    assert.equal(await registry.read.nonces([owner]), 1n);
    assert.equal(await registry.read.nonces([otherOwner]), 1n);
  });
  it("rejects a proof prepared against a consumed nonce", async () => {
    await activate();
    const registry = await deploy();
    const secondHash = keccak256(toHex("second evidence"));
    const stale = signature(await message(registry, secondHash));
    await registry.write.attest([
      owner,
      hash,
      deadline,
      signature(await message(registry)),
    ]);
    await viem.assertions.revertWithCustomError(
      registry.write.attest([owner, secondHash, deadline, stale]),
      registry,
      "InvalidSignature",
    );
  });
  it("fails closed when either precompile is inactive", async () => {
    await activate();
    const registry = await deploy();
    const proof = signature(await message(registry));
    await provider.request({
      method: "hardhat_setCode",
      params: [verifier, "0x"],
    });
    await viem.assertions.revertWithCustomError(
      registry.write.attest([owner, hash, deadline, proof]),
      registry,
      "PrecompileUnavailable",
    );
    await activate();
    await provider.request({
      method: "hardhat_setCode",
      params: [status, "0x"],
    });
    await viem.assertions.revertWithCustomError(
      registry.write.attest([owner, hash, deadline, proof]),
      registry,
      "PrecompileUnavailable",
    );
    await activate();
  });
});
