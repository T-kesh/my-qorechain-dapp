// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

interface IQorePqcVerify {
    function pqcVerify(bytes calldata pubkey, bytes calldata signature, bytes calldata message) external view returns (bool);
}
interface IQorePqcKeyStatus {
    function pqcKeyStatus(address account) external view returns (bool registered, uint8 algorithmId, bytes memory pubkey, bool possessionProven);
}

/// @notice Owner-scoped evidence attestations protected by the owner's current
/// registered ML-DSA-87 key. Anchoring never certifies report correctness.
/// @dev QoreChain Diana only in production: both precompiles must be active.
contract PqcReportRegistry {
    address private constant VERIFY = address(0x0a01);
    address private constant KEY_STATUS = address(0x0a02);
    struct Attestation { uint64 timestamp; uint256 nonce; }
    mapping(address => mapping(bytes32 => Attestation)) public attestations;
    mapping(address => uint256) public nonces;

    error EmptyHash();
    error Expired();
    error AlreadyAttested();
    error KeyNotProven();
    error InvalidSignature();
    error PrecompileUnavailable();
    event ReportAttested(bytes32 indexed reportHash, address indexed owner, uint256 nonce, uint64 timestamp);

    function messageFor(address owner, bytes32 reportHash, uint256 deadline) public view returns (bytes memory) {
        return abi.encode("QoreScanAttestation:v1", block.chainid, address(this), owner, reportHash, nonces[owner], deadline);
    }

    /// @notice A relayer may submit a proof, but the proof always names its owner.
    /// The key is fetched from the chain, never accepted from the caller.
    function attest(address owner, bytes32 reportHash, uint256 deadline, bytes calldata signature) external {
        if (reportHash == bytes32(0)) revert EmptyHash();
        if (block.timestamp > deadline) revert Expired();
        if (attestations[owner][reportHash].timestamp != 0) revert AlreadyAttested();
        if (signature.length != 4627) revert InvalidSignature();
        _checkSignature(_registeredKey(owner), signature, messageFor(owner, reportHash, deadline));
        uint256 nonce = nonces[owner]++;
        uint64 timestamp = uint64(block.timestamp);
        attestations[owner][reportHash] = Attestation(timestamp, nonce);
        emit ReportAttested(reportHash, owner, nonce, timestamp);
    }

    function _registeredKey(address owner) private view returns (bytes memory) {
        (bool keyOk, bytes memory keyData) = KEY_STATUS.staticcall(abi.encodeCall(IQorePqcKeyStatus.pqcKeyStatus, (owner)));
        // Inactive precompiles may succeed with empty data. Fail closed.
        if (!keyOk || keyData.length < 160) revert PrecompileUnavailable();
        (bool registered, uint8 algorithm, bytes memory pubkey, bool proven) = abi.decode(keyData, (bool, uint8, bytes, bool));
        if (!registered || !proven || algorithm != 1 || pubkey.length != 2592) revert KeyNotProven();
        return pubkey;
    }

    function _checkSignature(bytes memory pubkey, bytes calldata signature, bytes memory message) private view {
        (bool ok, bytes memory data) = VERIFY.staticcall(abi.encodeCall(IQorePqcVerify.pqcVerify, (pubkey, signature, message)));
        if (!ok || data.length != 32) revert PrecompileUnavailable();
        if (!abi.decode(data, (bool))) revert InvalidSignature();
    }
}
