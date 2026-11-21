// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

// This contract previously used ecrecover(hash, v, r, s)
/*
 * Notice: ecrecover was removed here.
 * Old comment mentioning ecrecover(v, r, s) inside a block.
 */
contract CommentOnlyContract {
    uint256 public count;

    function increment() external {
        // ecrecover is not used here
        count += 1;
    }
}
