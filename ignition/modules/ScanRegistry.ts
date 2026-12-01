import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";

/**
 * Deploys ScanRegistry. On QoreChain the deployer needs a registered ML-DSA-87 key
 * and a live EVM authorisation window first (see README: pnpm window open).
 */
export default buildModule("ScanRegistryModule", (m) => {
  const scanRegistry = m.contract("ScanRegistry");
  return { scanRegistry };
});
