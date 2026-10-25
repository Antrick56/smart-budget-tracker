import { useState, useEffect } from 'react';
import {
  HiOutlineShieldCheck,
  HiOutlineExclamationCircle,
  HiOutlineClock,
  HiOutlineCube,
  HiOutlineX,
  HiOutlineRefresh,
  HiOutlineCheckCircle,
} from 'react-icons/hi';
import { verifyTransactionIntegrity } from '../api/integrityApi';

export default function BlockchainIntegrityModal({
  isOpen,
  transaction,
  initialRecord,
  onClose,
  onRecordUpdated,
}) {
  const [isVerifying, setIsVerifying] = useState(false);
  const [verificationResult, setVerificationResult] = useState(null);
  const [error, setError] = useState(null);
  const [copiedField, setCopiedField] = useState(null);

  useEffect(() => {
    if (isOpen && transaction) {
      setVerificationResult(null);
      setError(null);
      // Auto-trigger verification when modal opens
      runVerification(transaction.id);
    }
  }, [isOpen, transaction]);

  if (!isOpen || !transaction) return null;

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

  const copyToClipboard = (text, fieldName) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedField(fieldName);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const status = verificationResult?.status || initialRecord?.status || 'PENDING';
  const blockNumber = verificationResult?.block_number ?? initialRecord?.block_number;
  const txHash = verificationResult?.blockchain_tx_hash || initialRecord?.blockchain_tx_hash;
  const recordHash = verificationResult?.record_hash || initialRecord?.record_hash;

  return (
    <div className="fixed inset-0 z-50 bg-[#08060D]/80 flex items-center justify-center p-4 backdrop-blur-md animate-fadeIn">
      <div className="bg-[#14101F] rounded-3xl max-w-lg w-full p-6 sm:p-7 shadow-2xl relative border border-[#2A2038] max-h-[90vh] overflow-y-auto animate-modal-scale">
        {/* Header */}
        <div className="flex justify-between items-start pb-4 border-b border-[#2A2038]">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-[#2A1747]/60 text-[#A855F7] flex items-center justify-center border border-[#8B5CF6]/30 shadow-sm">
              <HiOutlineShieldCheck size={26} />
            </div>
            <div>
              <h2 className="text-lg font-bold text-[#F8FAFC] tracking-tight">Blockchain Integrity</h2>
              <p className="text-xs text-[#A1A1AA] mt-0.5">
                Cryptographic audit trail anchored to local EVM node
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-[#71717A] hover:text-[#F8FAFC] p-1.5 rounded-xl hover:bg-[#1B1429] transition-all"
            aria-label="Close dialog"
          >
            <HiOutlineX size={18} />
          </button>
        </div>

        {/* Transaction Summary Card */}
        <div className="my-4 p-3.5 bg-[#0D0915] rounded-2xl border border-[#2A2038] flex items-center justify-between text-xs">
          <div>
            <span className="text-[#71717A] font-medium">Tx Ref:</span>{' '}
            <span className="font-bold text-[#F8FAFC] font-mono">#{transaction.id}</span>
          </div>
          <div>
            <span className="text-[#71717A] font-medium">Category:</span>{' '}
            <span className="font-semibold text-[#F8FAFC]">{transaction.category_name || 'N/A'}</span>
          </div>
          <div>
            <span className="text-[#71717A] font-medium">Amount:</span>{' '}
            <span
              className={`font-bold ${
                transaction.type === 'income' ? 'text-[#34D399]' : 'text-[#FB7185]'
              }`}
            >
              {transaction.type === 'income' ? '+' : '-'}₹
              {parseFloat(transaction.amount || 0).toLocaleString('en-IN')}
            </span>
          </div>
        </div>

        {/* Verification Status Banner */}
        <div className="mb-4">
          {isVerifying ? (
            <div className="p-4 rounded-2xl bg-[#2A1747]/40 border border-[#8B5CF6]/30 flex items-center gap-3 text-[#A855F7]">
              <div className="w-5 h-5 border-2 border-[#A855F7] border-t-transparent rounded-full animate-spin flex-shrink-0" />
              <div>
                <p className="text-sm font-bold text-[#F8FAFC]">Verifying On-Chain Proof...</p>
                <p className="text-xs text-[#A1A1AA] mt-0.5">
                  Recomputing canonical SHA-256 hash and checking smart contract record.
                </p>
              </div>
            </div>
          ) : error ? (
            <div className="p-4 rounded-2xl bg-[#FB7185]/10 border border-[#FB7185]/30 flex items-start gap-3 text-[#FB7185]">
              <HiOutlineExclamationCircle size={22} className="flex-shrink-0 mt-0.5 text-[#FB7185]" />
              <div>
                <p className="text-sm font-bold text-[#FB7185]">Verification Request Failed</p>
                <p className="text-xs text-[#FB7185]/80 mt-0.5">{error}</p>
              </div>
            </div>
          ) : status === 'VERIFIED' ? (
            <div className="p-4 rounded-2xl bg-[#34D399]/10 border border-[#34D399]/30 flex items-start gap-3 text-[#34D399]">
              <HiOutlineCheckCircle size={22} className="text-[#34D399] flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-bold text-[#34D399]">Cryptographically Verified</p>
                <p className="text-xs text-[#34D399]/80 mt-0.5 leading-relaxed">
                  {verificationResult?.detail ||
                    'Transaction data matches the immutable record anchored on the blockchain.'}
                </p>
              </div>
            </div>
          ) : status === 'TAMPERED' ? (
            <div className="p-4 rounded-2xl bg-[#FB7185]/15 border border-[#FB7185]/40 flex items-start gap-3 text-[#FB7185]">
              <HiOutlineExclamationCircle size={24} className="text-[#FB7185] flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-extrabold text-[#FB7185]">Tampering Detected</p>
                <p className="text-xs text-[#FB7185]/80 mt-0.5 leading-relaxed">
                  WARNING: Current transaction data does NOT match the on-chain cryptographic record.
                  Data may have been altered outside the application.
                </p>
              </div>
            </div>
          ) : status === 'PENDING' ? (
            <div className="p-4 rounded-2xl bg-[#FBBF24]/10 border border-[#FBBF24]/30 flex items-start gap-3 text-[#FBBF24]">
              <HiOutlineClock size={22} className="text-[#FBBF24] flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-bold text-[#FBBF24]">Anchoring In Progress</p>
                <p className="text-xs text-[#FBBF24]/80 mt-0.5">
                  Transaction is queued for asynchronous mining on the blockchain.
                </p>
              </div>
            </div>
          ) : status === 'FAILED' ? (
            <div className="p-4 rounded-2xl bg-[#FB7185]/10 border border-[#FB7185]/30 flex items-start gap-3 text-[#FB7185]">
              <HiOutlineExclamationCircle size={22} className="text-[#FB7185] flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-bold text-[#FB7185]">Anchoring Failed</p>
                <p className="text-xs text-[#FB7185]/80 mt-0.5">
                  Blockchain transaction submission failed. The financial record remains valid in the primary database.
                </p>
              </div>
            </div>
          ) : status === 'BLOCKCHAIN_UNAVAILABLE' ? (
            <div className="p-4 rounded-2xl bg-[#FBBF24]/10 border border-[#FBBF24]/30 flex items-start gap-3 text-[#FBBF24]">
              <HiOutlineCube size={22} className="text-[#FBBF24] flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-bold text-[#FBBF24]">Blockchain Node Unavailable</p>
                <p className="text-xs text-[#FBBF24]/80 mt-0.5">
                  Cannot reach the local EVM node. Local database record is intact.
                </p>
              </div>
            </div>
          ) : (
            <div className="p-4 rounded-2xl bg-[#0D0915] border border-[#2A2038] flex items-start gap-3 text-[#71717A]">
              <HiOutlineCube size={22} className="text-[#71717A] flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-bold text-[#A1A1AA]">Not Anchored</p>
                <p className="text-xs text-[#71717A] mt-0.5">
                  This transaction does not have an on-chain integrity record.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Non-Sensitive Blockchain Metadata */}
        <div className="space-y-3 bg-[#0D0915] rounded-2xl p-4.5 border border-[#2A2038] text-xs">
          <div className="flex items-center justify-between pb-2.5 border-b border-[#2A2038]">
            <span className="text-[#71717A] font-semibold uppercase tracking-wider text-[11px]">Network</span>
            <span className="font-mono text-[#F8FAFC] font-semibold">Local Hardhat EVM (31337)</span>
          </div>

          <div className="flex items-center justify-between pb-2.5 border-b border-[#2A2038]">
            <span className="text-[#71717A] font-semibold uppercase tracking-wider text-[11px]">Block Number</span>
            <span className="font-mono text-[#F8FAFC] font-bold">
              {blockNumber ? `#${blockNumber}` : '—'}
            </span>
          </div>

          <div className="pb-2.5 border-b border-[#2A2038]">
            <div className="flex justify-between items-center mb-1.5">
              <span className="text-[#71717A] font-semibold uppercase tracking-wider text-[11px]">Blockchain Tx Hash</span>
              {txHash && (
                <button
                  onClick={() => copyToClipboard(txHash, 'txHash')}
                  className="text-[#A855F7] hover:text-[#EC4899] font-semibold text-[11px] px-2 py-0.5 bg-[#2A1747] hover:bg-[#2A1747]/80 rounded-md border border-[#8B5CF6]/30 transition-all"
                >
                  {copiedField === 'txHash' ? 'Copied!' : 'Copy Hash'}
                </button>
              )}
            </div>
            <div className="font-mono text-[11px] text-[#A1A1AA] break-all bg-[#08060D] p-2.5 rounded-xl border border-[#2A2038]">
              {txHash || 'Pending confirmation'}
            </div>
          </div>

          <div>
            <div className="flex justify-between items-center mb-1.5">
              <span className="text-[#71717A] font-semibold uppercase tracking-wider text-[11px]">Canonical SHA-256 Hash</span>
              {recordHash && (
                <button
                  onClick={() => copyToClipboard(recordHash, 'recordHash')}
                  className="text-[#A855F7] hover:text-[#EC4899] font-semibold text-[11px] px-2 py-0.5 bg-[#2A1747] hover:bg-[#2A1747]/80 rounded-md border border-[#8B5CF6]/30 transition-all"
                >
                  {copiedField === 'recordHash' ? 'Copied!' : 'Copy Hash'}
                </button>
              )}
            </div>
            <div className="font-mono text-[11px] text-[#A1A1AA] break-all bg-[#08060D] p-2.5 rounded-xl border border-[#2A2038]">
              {recordHash || 'Generated on anchor'}
            </div>
          </div>
        </div>

        {/* Privacy & Security Note */}
        <p className="text-[11px] text-[#71717A] mt-3.5 px-2 text-center leading-relaxed">
          Security: Only cryptographic SHA-256 hashes are anchored on-chain. Sensitive notes and user identity remain strictly confidential.
        </p>

        {/* Footer Actions */}
        <div className="mt-5 pt-3.5 border-t border-[#2A2038] flex items-center justify-end gap-2.5">
          <button
            onClick={() => runVerification(transaction.id)}
            disabled={isVerifying}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-gradient-to-r from-[#8B5CF6] to-[#DB2777] hover:opacity-90 disabled:opacity-50 text-white rounded-xl text-xs font-semibold shadow-sm transition-all active:scale-[0.98]"
          >
            <HiOutlineRefresh size={14} className={isVerifying ? 'animate-spin' : ''} />
            {isVerifying ? 'Verifying...' : 'Re-Verify Proof'}
          </button>
          <button
            onClick={onClose}
            className="px-4 py-2.5 bg-[#1B1429] border border-[#2A2038] hover:bg-[#2A1747] text-[#A1A1AA] hover:text-[#F8FAFC] rounded-xl text-xs font-semibold transition-all"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
