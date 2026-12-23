# Security Specification — BDKING99 Firestore Rules

## 1. Data Invariants
1. Default-deny catch-all at the root of `match /databases/{database}/documents`.
2. Users cannot self-assign `role: 'admin'`, modify another user's profile/wallet/PII, or forge unverified email claims (`email_verified == true` is mandatory for admin and member writes).
3. PII (`email`, `phone`) is isolated under `/users/{userId}/private/info` and readable strictly by `owner` or `isAdmin()`.
4. `depositAccounts`, `games`, and `matches` are publicly readable configuration collections so all devices show live bKash/Nagad numbers and fixtures immediately, and writable ONLY by `isAdmin()`.
5. Member `transactions` can only be created as `status == 'pending'` (except the fixed daily refill capped at 1000 coins) and can ONLY be transitioned to `approved` or `rejected` by `isAdmin()`. Once terminal (`approved` / `rejected`), non-admins can never modify them.
6. All document IDs are checked with `isValidId()`, all strings enforce `.size()` limits, all timestamps enforce `request.time`, and all creates enforce `hasAll` + `hasOnly`.

## 2. Dirty Dozen Payloads (Must All Return PERMISSION_DENIED)
1. **Self-assigned admin role on signup:** `users/u1` create with `role: 'admin'`.
2. **Email spoofing without verification:** `depositAccounts/bkash` write with `email: 'ojmut909@gmail.com'`, `email_verified: false`.
3. **Cross-user PII read:** `users/u2/private/info` get by `u1` (non-owner, non-admin).
4. **Shadow ghost field injection:** `users/u1` create including extra `isVerified: true`.
5. **Non-admin editing bKash/Nagad number:** `depositAccounts/bkash` update by regular user `u1`.
6. **Non-admin approving own deposit request:** `transactions/tx1` update changing `status` from `'pending'` to `'approved'` by `u1`.
7. **Creating pre-approved fake deposit:** `transactions/tx2` create with `type: 'deposit_demo'`, `status: 'approved'`, `amount: 50000` by `u1`.
8. **Mutating terminal transaction:** `transactions/tx1` update after `status == 'approved'` by `u1`.
9. **ID poisoning attack:** `boundWallets/${'a'.repeat(200)}` create with oversized document ID.
10. **Blanket list scraping:** `users` list query by `u1` without scoping to `id == u1`.
11. **Value poisoning on wallet balance:** `wallets/u1` update with `balance: '99999999'` (string) or negative number.
12. **Client-forged timestamp:** `gameHistory/g1` create with `createdAt` not matching `request.time`.
