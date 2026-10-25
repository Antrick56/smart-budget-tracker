// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title TransactionIntegrity
 * @notice Anchors SHA-256 hashes of financial transaction records on-chain
 *         so the backend can prove a transaction has not been altered.
 *
 * Security notes:
 *  - Only a hash is stored, never raw financial data, PII, passwords, or keys.
 *  - Duplicate anchoring for the same transactionId is rejected.
 *  - A transactionId of 0 is rejected to guard against uninitialised calls.
 */
contract TransactionIntegrity {
    // Data structures
    struct IntegrityRecord {
        bytes32 recordHash;   // SHA-256 hash of the canonical transaction payload
        uint256 timestamp;    // Block timestamp when the record was anchored
        address reporter;     // Address of the backend wallet that submitted the anchor
    }

    // State
    mapping(uint256 => IntegrityRecord) private _records;

    // Events
    event RecordAnchored(
        uint256 indexed transactionId,
        bytes32 indexed recordHash,
        uint256 timestamp
    );

    // Errors
    error InvalidTransactionId();
    error AlreadyAnchored(uint256 transactionId);
    error InvalidHash();

    // Anchor a SHA-256 integrity hash for a PostgreSQL transaction record.
    function anchorRecord(uint256 transactionId, bytes32 recordHash) external {
        if (transactionId == 0) revert InvalidTransactionId();
        if (recordHash == bytes32(0)) revert InvalidHash();
        if (_records[transactionId].timestamp != 0) revert AlreadyAnchored(transactionId);

        _records[transactionId] = IntegrityRecord({
            recordHash: recordHash,
            timestamp:  block.timestamp,
            reporter:   msg.sender
        });

        emit RecordAnchored(transactionId, recordHash, block.timestamp);
    }

    // Retrieve the stored integrity record for a transaction.
    function getRecord(uint256 transactionId)
        external
        view
        returns (bytes32 recordHash, uint256 timestamp, address reporter)
    {
        IntegrityRecord storage rec = _records[transactionId];
        return (rec.recordHash, rec.timestamp, rec.reporter);
    }

    // Verify whether a given hash matches the on-chain record.
    function verifyRecord(uint256 transactionId, bytes32 expectedHash)
        external
        view
        returns (bool)
    {
        IntegrityRecord storage rec = _records[transactionId];
        return rec.timestamp != 0 && rec.recordHash == expectedHash;
    }

    // Check whether a record already exists for a transaction ID.
    function recordExists(uint256 transactionId) external view returns (bool) {
        return _records[transactionId].timestamp != 0;
    }
}
