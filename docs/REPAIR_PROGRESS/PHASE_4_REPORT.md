# Phase 4 Report — Auth Verification & Blockchain Integrity Fixes

**Date:** 2026-12-14  
**Scope:** Hardening email verification token atomicity, cooldown cleanup, signup enumeration prevention, blockchain resource cleanup, and confirmed transaction immutability.

---

## 1. Bugs Fixed
1. **Signup Unauthenticated Resend & Name-Injection Risk ([authService.js](file:///d:/smart-budget-tracker/backend/src/services/authService.js#L44-L53)):**
   - Removed automatic unauthenticated verification email dispatch (using caller-supplied `name` without cooldown) when re-signing up with an existing unverified email; still preserves `409` (`verification_pending: true`) response guidance.
2. **Atomic Email Verification Claim & Rollback ([authService.js](file:///d:/smart-budget-tracker/backend/src/services/authService.js#L230-L280)):**
   - Used atomic `.update({ used_at }).is('used_at', null)` on `email_verification_tokens` and added rollback (`used_at: null`) if `users.is_email_verified` update fails.
3. **Resend Cooldown Lockout on Delivery Failure ([authService.js](file:///d:/smart-budget-tracker/backend/src/services/authService.js#L525-L545)):**
   - Deleted newly inserted unused token rows inside `_issueAndSendToken` if `emailService.sendVerificationEmail` throws so users are not stuck behind `RESEND_COOLDOWN_MS`.
4. **Blockchain Anchoring & Socket/Timer Leaks ([integrityService.js](file:///d:/smart-budget-tracker/backend/src/services/integrityService.js#L73-L120), [L185-L275](file:///d:/smart-budget-tracker/backend/src/services/integrityService.js#L185-L275)):**
   - Cleaned up `setTimeout` timers and `ethers.JsonRpcProvider.destroy()` in `getNodeStatus`.
   - Stopped inserting bogus `FAILED` rows into `blockchain_records` when blockchain env vars are unconfigured.
   - Preserved existing `blockchain_tx_hash`/`block_number` in `markConfirmed` when `alreadyAnchored` recovers on-chain state, and verified `onChainHash === hashBytes32` before marking confirmed.
5. **Anchored Transaction Edit Integrity ([transactionController.js](file:///d:/smart-budget-tracker/backend/src/controllers/transactionController.js#L46-L70)):**
   - Blocked mutations to hashed fields (`amount`, `type`, `category_id`, `date`) on `CONFIRMED` blockchain-anchored transactions (`HTTP 409`) while keeping `note` edits allowed.

## 2. Verification Results
- Added [phase4_auth_and_blockchain.test.js](file:///d:/smart-budget-tracker/backend/src/__tests__/phase4_auth_and_blockchain.test.js) (`5/5 PASS`).
- Full backend test suite (`npm test`): **54 passed, 0 failed, 0 skipped** across **12 suites** (`1776.82ms`).
