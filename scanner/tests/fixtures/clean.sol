// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract CleanContract {
    function hashData(bytes memory data) public pure returns (bytes32) {
        return keccak256(data);
    }
}
