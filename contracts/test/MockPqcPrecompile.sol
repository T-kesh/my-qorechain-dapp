// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;
/// @dev TEST ONLY. Digest equality is NOT cryptographic signature verification.
contract MockPqcPrecompile {
    function pqcKeyStatus(address account) external pure returns (bool, uint8, bytes memory, bool) {
        bytes memory key = new bytes(2592);
        return (account != address(0), 1, key, account != address(0));
    }
    function pqcVerify(bytes calldata, bytes calldata signature, bytes calldata message) external pure returns (bool) {
        return signature.length == 4627 && bytes32(signature[0:32]) == keccak256(message);
    }
}
