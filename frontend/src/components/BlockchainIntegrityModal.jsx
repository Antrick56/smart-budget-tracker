import { useState, useEffect } from 'react';
import {
  HiOutlineShieldCheck,
  HiOutlineExclamationCircle,
  HiOutlineClock,
  HiOutlineCube,
  HiOutlineRefresh,
  HiOutlineCheckCircle,
} from 'react-icons/hi';
import { verifyTransactionIntegrity } from '../api/integrityApi';
import { usePreferences } from '../context/PreferencesContext';
import { Modal, Button, StatusBadge } from './ui';

export default function BlockchainIntegrityModal({
  isOpen,
  transaction,
  initialRecord,
  onClose,
  onRecordUpdated,
}) {
  const { formatCurrency } = usePreferences();
  const [isVerifying, setIsVerifying] = useState(false);
  const [verificationResult, setVerificationResult] = useState(null);
  const [error, setError] = useState(null);
  const [copiedField, setCopiedField] = useState(null);

  useEffect(() => {
    if (isOpen && transaction) {
      setVerificationResult(null);
      setError(null);
      runVerification(transaction.id);
    }
  }, [isOpen, transaction]);

  if (!transaction) return null;

  async function runVerification(txId) {
    setIsVerifying(true);
    setError(null);
    try {
      const res = await verifyTransactionIntegrity(txId);
      if (res.success && res.data) {
        setVerificationResult(res.data);
        if (onRecordUpdated) {
          onRecordUpdated(txId, res.data);
        }
      } else {
        setError(res.message || 'Verification returned unexpected result.');
      }
    } catch (err) {
      const msg =
        err.response?.data?.message ||
        err.message ||
        'Failed to connect to verification service.';
      setError(msg);
    } finally {
      setIsVerifying(false);
    }
  }

  const copyToClipboard = async (text, fieldName) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(fieldName);
      setTimeout(() => setCopiedField(null), 2000);
    } catch {
      // Clipboard API may be denied in insecure or restricted contexts
    }
  };

  const status = verificationResult?.status || initialRecord?.status || 'NOT_ANCHORED';
  const blockNumber = verificationResult?.block_number ?? initialRecord?.block_number;
  const txHash = verificationResult?.blockchain_tx_hash || initialRecord?.blockchain_tx_hash;
  const recordHash = verificationResult?.record_hash || initialRecord?.record_hash;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Ledger Integrity Proof"
      subtitle="Cryptographic SHA-256 hash & optional EVM audit trail"
      icon={HiOutlineShieldCheck}
      size="lg"
    >
      {/* Transaction Summary Card */}
      <div className="mb-4 p-3.5 bg-[#0D0915] rounded-2xl border border-[#2A2038] flex flex-wrap items-center justify-between gap-2 text-xs">
        <div>
          <span className="text-[#9494A6] font-medium">Tx Ref:</span>{' '}
          <span className="font-bold text-[#F8FAFC] font-mono">#{transaction.id}</span>
        </div>
        <div>
          <span className="text-[#9494A6] font-medium">Category:</span>{' '}
          <span className="font-semibold text-[#F8FAFC]">{transaction.category_name || 'N/A'}</span>
        </div>
        <div>
          <span className="text-[#9494A6] font-medium">Amount:</span>{' '}
          <span
            className={`font-bold tabular-nums ${
              transaction.type === 'income' ? 'text-[#34D399]' : 'text-[#FB7185]'
            }`}
          >
            {transaction.type === 'income' ? '+' : '-'}
            {formatCurrency(transaction.amount || 0)}
          </span>
        </div>
      </div>

      {/* Verification Status Banner */}
      <div className="mb-4">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#9494A6]">
            Verification Status
          </span>
          <StatusBadge status={error ? 'ERROR' : status} />
        </div>

        {isVerifying ? (
          <div className="p-4 rounded-2xl bg-[#2A1747]/40 border border-[#8B5CF6]/30 flex items-center gap-3 text-[#A855F7]">
            <div className="w-5 h-5 border-2 border-[#A855F7] border-t-transparent rounded-full animate-spin flex-shrink-0" />
            <div>
              <p className="text-sm font-bold text-[#F8FAFC]">Verifying Integrity Proof...</p>
              <p className="text-xs text-[#B4B4C0] mt-0.5">
                Recomputing canonical SHA-256 hash and checking blockchain ledger state.
              </p>
            </div>
          </div>
        ) : error ? (
          <div className="p-4 rounded-2xl bg-[#FB7185]/10 border border-[#FB7185]/30 flex items-start gap-3 text-[#FB7185]">
            <HiOutlineExclamationCircle size={22} className="flex-shrink-0 mt-0.5 text-[#FB7185]" aria-hidden="true" />
            <div>
              <p className="text-sm font-bold text-[#FB7185]">Verification Request Failed</p>
              <p className="text-xs text-[#B4B4C0] mt-0.5">{error}</p>
            </div>
          </div>
        ) : status === 'VERIFIED' ? (
          <div className="p-4 rounded-2xl bg-[#34D399]/10 border border-[#34D399]/30 flex items-start gap-3 text-[#34D399]">
            <HiOutlineCheckCircle size={22} className="text-[#34D399] flex-shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="text-sm font-bold text-[#34D399]">Cryptographically Verified</p>
              <p className="text-xs text-[#B4B4C0] mt-0.5 leading-relaxed">
                {verificationResult?.detail ||
                  'Transaction data matches the immutable record anchored on the blockchain.'}
              </p>
            </div>
          </div>
        ) : status === 'TAMPERED' ? (
          <div className="p-4 rounded-2xl bg-[#FB7185]/15 border border-[#FB7185]/40 flex items-start gap-3 text-[#FB7185]">
            <HiOutlineExclamationCircle size={24} className="text-[#FB7185] flex-shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="text-sm font-extrabold text-[#FB7185]">Tampering Detected</p>
              <p className="text-xs text-[#B4B4C0] mt-0.5 leading-relaxed">
                WARNING: Current transaction data does NOT match the on-chain cryptographic record.
                Data may have been altered outside the application.
              </p>
            </div>
          </div>
        ) : status === 'PENDING' ? (
          <div className="p-4 rounded-2xl bg-[#FBBF24]/10 border border-[#FBBF24]/30 flex items-start gap-3 text-[#FBBF24]">
            <HiOutlineClock size={22} className="text-[#FBBF24] flex-shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="text-sm font-bold text-[#FBBF24]">Anchoring In Progress</p>
              <p className="text-xs text-[#B4B4C0] mt-0.5">
                Transaction is queued for asynchronous confirmation on the ledger.
              </p>
            </div>
          </div>
        ) : status === 'FAILED' ? (
          <div className="p-4 rounded-2xl bg-[#FB7185]/10 border border-[#FB7185]/30 flex items-start gap-3 text-[#FB7185]">
            <HiOutlineExclamationCircle size={22} className="text-[#FB7185] flex-shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="text-sm font-bold text-[#FB7185]">Anchoring Failed</p>
              <p className="text-xs text-[#B4B4C0] mt-0.5">
                Blockchain transaction submission failed. Your financial record remains safe in the primary database.
              </p>
            </div>
          </div>
        ) : status === 'BLOCKCHAIN_UNAVAILABLE' ? (
          <div className="p-4 rounded-2xl bg-[#FBBF24]/10 border border-[#FBBF24]/30 flex items-start gap-3 text-[#FBBF24]">
            <HiOutlineCube size={22} className="text-[#FBBF24] flex-shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="text-sm font-bold text-[#FBBF24]">Blockchain Node Not Configured / Offline</p>
              <p className="text-xs text-[#B4B4C0] mt-0.5">
                EVM node is not reachable in this environment. Primary database record remains intact.
              </p>
            </div>
          </div>
        ) : (
          <div className="p-4 rounded-2xl bg-[#0D0915] border border-[#2A2038] flex items-start gap-3 text-[#9494A6]">
            <HiOutlineCube size={22} className="text-[#9494A6] flex-shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="text-sm font-bold text-[#F8FAFC]">Not Anchored</p>
              <p className="text-xs text-[#B4B4C0] mt-0.5">
                This transaction does not currently have an on-chain anchor record.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Non-Sensitive Blockchain Metadata */}
      <div className="space-y-3 bg-[#0D0915] rounded-2xl p-4 border border-[#2A2038] text-xs">
        <div className="flex items-center justify-between pb-2.5 border-b border-[#2A2038]">
          <span className="text-[#9494A6] font-semibold uppercase tracking-wider text-xs">Network</span>
          <span className="font-mono text-[#F8FAFC] font-semibold">Hardhat / EVM Ledger</span>
        </div>

        <div className="flex items-center justify-between pb-2.5 border-b border-[#2A2038]">
          <span className="text-[#9494A6] font-semibold uppercase tracking-wider text-xs">Block Number</span>
          <span className="font-mono text-[#F8FAFC] font-bold tabular-nums">
            {blockNumber ? `#${blockNumber}` : '—'}
          </span>
        </div>

        <div className="pb-2.5 border-b border-[#2A2038]">
          <div className="flex justify-between items-center mb-1.5">
            <span className="text-[#9494A6] font-semibold uppercase tracking-wider text-xs">Blockchain Tx Hash</span>
            {txHash && (
              <button
                type="button"
                onClick={() => copyToClipboard(txHash, 'txHash')}
                className="text-[#C084FC] hover:text-[#F8FAFC] font-semibold text-xs px-2.5 py-1 bg-[#2A1747] hover:bg-[#3B2163] rounded-md border border-[#8B5CF6]/30 transition-all"
              >
                {copiedField === 'txHash' ? 'Copied!' : 'Copy Hash'}
              </button>
            )}
          </div>
          <div className="font-mono text-xs text-[#B4B4C0] break-all bg-[#08060D] p-2.5 rounded-xl border border-[#2A2038]">
            {txHash || 'Pending confirmation'}
          </div>
        </div>

        <div>
          <div className="flex justify-between items-center mb-1.5">
            <span className="text-[#9494A6] font-semibold uppercase tracking-wider text-xs">Canonical SHA-256 Hash</span>
            {recordHash && (
              <button
                type="button"
                onClick={() => copyToClipboard(recordHash, 'recordHash')}
                className="text-[#C084FC] hover:text-[#F8FAFC] font-semibold text-xs px-2.5 py-1 bg-[#2A1747] hover:bg-[#3B2163] rounded-md border border-[#8B5CF6]/30 transition-all"
              >
                {copiedField === 'recordHash' ? 'Copied!' : 'Copy Hash'}
              </button>
            )}
          </div>
          <div className="font-mono text-xs text-[#B4B4C0] break-all bg-[#08060D] p-2.5 rounded-xl border border-[#2A2038]">
            {recordHash || 'Generated on anchor'}
          </div>
        </div>
      </div>

      {/* Privacy & Security Note */}
      <p className="text-xs text-[#9494A6] mt-3.5 px-2 text-center leading-relaxed">
        Security: Only cryptographic SHA-256 hashes are anchored on-chain. Sensitive notes and identity details remain strictly private.
      </p>

      {/* Footer Actions */}
      <div className="mt-5 pt-3.5 border-t border-[#2A2038] flex items-center justify-end gap-2.5">
        <Button variant="secondary" onClick={onClose}>
          Close
        </Button>
        <Button
          variant="primary"
          loading={isVerifying}
          onClick={() => runVerification(transaction.id)}
        >
          <HiOutlineRefresh size={15} className={isVerifying ? 'animate-spin' : ''} aria-hidden="true" />
          {isVerifying ? 'Verifying...' : 'Re-Verify Proof'}
        </Button>
      </div>
    </Modal>
  );
}
