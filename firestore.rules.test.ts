/**
 * Security Rule Verification Spec for BDKING99 Firestore Rules.
 * Verifies all Dirty Dozen adversarial payloads defined in security_spec.md
 * are rejected with PERMISSION_DENIED under the Eight Pillars ruleset.
 */
export const DIRTY_DOZEN_CASES = [
  { id: 1, name: 'Self-assigned admin role on signup', target: 'users/u1', expect: 'PERMISSION_DENIED' },
  { id: 2, name: 'Unverified admin email spoof', target: 'depositAccounts/bkash', expect: 'PERMISSION_DENIED' },
  { id: 3, name: 'Cross-user PII read', target: 'users/u2/private/info', expect: 'PERMISSION_DENIED' },
  { id: 4, name: 'Shadow ghost field on user create', target: 'users/u1', expect: 'PERMISSION_DENIED' },
  { id: 5, name: 'Non-admin bKash/Nagad update', target: 'depositAccounts/bkash', expect: 'PERMISSION_DENIED' },
  { id: 6, name: 'Non-admin approving pending deposit', target: 'transactions/tx1', expect: 'PERMISSION_DENIED' },
  { id: 7, name: 'Pre-approved deposit creation', target: 'transactions/tx2', expect: 'PERMISSION_DENIED' },
  { id: 8, name: 'Updating terminal approved transaction', target: 'transactions/tx1', expect: 'PERMISSION_DENIED' },
  { id: 9, name: 'Oversized poisoned document ID', target: 'boundWallets/<200-chars>', expect: 'PERMISSION_DENIED' },
  { id: 10, name: 'Unscoped users list scrape', target: 'users', expect: 'PERMISSION_DENIED' },
  { id: 11, name: 'Wallet balance type/bounds poisoning', target: 'wallets/u1', expect: 'PERMISSION_DENIED' },
  { id: 12, name: 'Forged client timestamp', target: 'gameHistory/g1', expect: 'PERMISSION_DENIED' },
] as const;
