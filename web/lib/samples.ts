export const SAMPLES = {
  solidity: {
    path: "contracts/LegacyVault.sol",
    content: `// Example: classical authorization remains a quantum migration target.
// This scanner does not detect all ordinary contract vulnerabilities.
pragma solidity ^0.8.28;

import { ECDSA } from "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";

contract LegacyVault {
    address public owner;
    uint256 public nonce;

    constructor() { owner = msg.sender; }

    function approve(bytes32 actionHash, bytes calldata signature) external {
        bytes32 digest = keccak256(abi.encode(
            block.chainid, address(this), nonce, actionHash
        ));
        require(ECDSA.recover(digest, signature) == owner, "Unauthorized");
        nonce++;
    }
}
`,
  },
  rust: {
    path: "src/authorization.rs",
    content: `use cosmwasm_std::{Deps, StdResult};
use ed25519_dalek::Verifier;

pub fn verify_action(deps: Deps, hash: &[u8], sig: &[u8], key: &[u8]) -> StdResult<bool> {
    let authorized = deps.api.secp256k1_verify(hash, sig, key)?;
    Ok(authorized)
}
`,
  },
  js: {
    path: "src/authentication.ts",
    content: `import { verifyMessage as verify } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import * as secp from "@noble/secp256k1";

export async function authenticate(message: string, signature: string) {
    return verify({ message, signature });
}

export function createSigner(privateKey: string) {
    return privateKeyToAccount(privateKey);
}
`,
  },
};
export const MIGRATED_SAMPLE = `// Illustrative migration pattern. See contracts/PqcReportRegistry.sol
// for the implemented and tested version. Testnet precompiles required.
pragma solidity ^0.8.28;

interface IQorePQC {
    function pqcVerify(bytes calldata key, bytes calldata sig,
        bytes calldata message) external view returns (bool);
}

contract PqcApproval {
    IQorePQC constant PQC = IQorePQC(address(0x0a01));
    bytes public ownerPqcKey;
    uint256 public nonce;

    constructor(bytes memory trustedKey) {
        require(trustedKey.length == 2592, "Invalid ML-DSA-87 key");
        ownerPqcKey = trustedKey;
    }

    function approve(bytes32 actionHash, bytes calldata signature,
        uint256 deadline) external {
        require(block.timestamp <= deadline, "Expired");
        bytes memory message = abi.encode("QoreScanApproval:v1",
            block.chainid, address(this), nonce, actionHash, deadline);
        require(PQC.pqcVerify(ownerPqcKey, signature, message), "Invalid proof");
        nonce++;
    }
}
// No flagged patterns does not certify security. The trusted-key setup,
// deployed bytecode, dependencies and verification precompile need review.
`;
