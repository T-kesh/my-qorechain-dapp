import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";
export default buildModule("PqcReportRegistryModule", m => ({ registry: m.contract("PqcReportRegistry") }));
