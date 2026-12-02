// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
// Scanner fixture, deliberately classical. Not a production vault.
contract LegacyVault {
    address public immutable owner;
    uint256 public nonce;
    constructor() { owner = msg.sender; }
    function approve(bytes32 action, uint8 v, bytes32 r, bytes32 s) external {
        bytes32 digest = keccak256(abi.encode(block.chainid, address(this), nonce, action));
        require(ecrecover(digest, v, r, s) == owner, "Unauthorized");
        nonce++;
    }
}
