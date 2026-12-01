// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

/// @title ScanRegistry
/// @notice Minimal immutable registry for anchoring QoreScan report hashes on-chain.
contract ScanRegistry {
    struct Anchor {
        address owner;
        uint64 timestamp;
        string ref;
    }

    mapping(bytes32 => Anchor) private anchors;

    error EmptyHash();
    error AlreadyAnchored();
    error RefTooLong();

    event ReportAnchored(
        bytes32 indexed reportHash,
        address indexed owner,
        string ref,
        uint64 timestamp
    );

    /// @notice Anchor a scan report hash with an optional reference string (max 200 bytes).
    function anchor(bytes32 reportHash, string calldata ref) external {
        if (reportHash == bytes32(0)) revert EmptyHash();
        if (anchors[reportHash].timestamp != 0) revert AlreadyAnchored();
        if (bytes(ref).length > 200) revert RefTooLong();

        uint64 ts = uint64(block.timestamp);
        anchors[reportHash] = Anchor({
            owner: msg.sender,
            timestamp: ts,
            ref: ref
        });

        emit ReportAnchored(reportHash, msg.sender, ref, ts);
    }

    /// @notice Verify whether a report hash has been anchored and return its metadata.
    function verify(
        bytes32 reportHash
    )
        external
        view
        returns (bool exists, address owner, uint64 timestamp, string memory ref)
    {
        Anchor storage entry = anchors[reportHash];
        exists = entry.timestamp != 0;
        return (exists, entry.owner, entry.timestamp, entry.ref);
    }
}
