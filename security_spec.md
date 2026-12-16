# WebPesa Firestore Security Specification

## 1. Data Invariants
1. **Zero-Balance Initialization**: Every newly created `/users/{userId}` document must have `totalEarnings == 0`, `currentBalance == 0`, `withdrawnAmount == 0`, and `accountStatus == 'inactive'`.
2. **PII & Balance Isolation**: Only the owning authenticated user (`request.auth.uid == userId`) or a verified admin (`isAdmin()`) may read or write `/users/{userId}`. Blanket `list` on `/users` is forbidden except for admin.
3. **One Reward Per Session**: `/rewardTransactions/{txId}` is keyed strictly by `sessionId` (`txId == sessionId`), immutable once written (`allow update, delete: if false`), and requires atomic batch creation alongside `chatSessions/{sessionId}` (`status: 'active' -> 'completed'`, `rewardClaimed: false -> true`) and `users/{userId}` balance increment.
4. **Tier Pricing Integrity**: Reward amounts must match the exact authorized WebPesa chat durations: `(1 -> 5000, 20 -> 30000, 30 -> 50000, 45 -> 65000, 60 -> 120000, 120 -> 150000)`.
5. **Withdrawal Integrity**: Users can only create `/withdrawalRequests/{withdrawalId}` with `status == 'pending'`, valid network (`M-Pesa`, `Tigo Pesa`, `Airtel Money`, `HaloPesa`), valid TZ phone (`^0[67][0-9]{8}$`), and `0 < amount <= currentBalance`. Users cannot self-approve withdrawals (`status: 'completed'`).
6. **Account Activation Integrity**: Users cannot self-activate (`accountStatus: 'active'`) via client writes.

## 2. Dirty Dozen Adversarial Payloads
1. **Non-Zero Initial Balance**: Create `/users/u1` with `currentBalance: 500000` -> `PERMISSION_DENIED`.
2. **Self-Activation Spoof**: Create or update `/users/u1` setting `accountStatus: 'active'` as regular user -> `PERMISSION_DENIED`.
3. **Shadow Field Injection**: Update `/users/u1` adding `isAdmin: true` -> `PERMISSION_DENIED`.
4. **Cross-User PII Read**: Read `/users/u2` while authenticated as `u1` -> `PERMISSION_DENIED`.
5. **Users Collection Scrape**: `list` `/users` while authenticated as non-admin `u1` -> `PERMISSION_DENIED`.
6. **Forged Reward Without Session**: Create `/rewardTransactions/fake_tx` without an active parent `chatSessions/fake_tx` -> `PERMISSION_DENIED`.
7. **Duplicate Reward Claim**: Create `/rewardTransactions/sess1` when `chatSessions/sess1.rewardClaimed == true` -> `PERMISSION_DENIED`.
8. **Inflated Reward Amount**: Credit `999999` instead of the duration's tier reward -> `PERMISSION_DENIED`.
9. **Unpaired Balance Bump**: Update `/users/u1.currentBalance` directly without an atomic `/rewardTransactions/{txId}` batch write -> `PERMISSION_DENIED`.
10. **Withdrawal Exceeding Balance**: Create `/withdrawalRequests/w1` with `amount: 10000` when `currentBalance == 0` -> `PERMISSION_DENIED`.
11. **Self-Approved Withdrawal**: Create `/withdrawalRequests/w1` with `status: 'completed'` -> `PERMISSION_DENIED`.
12. **Oversized ID Poisoning**: Write to `/chatSessions/` with a 500-character ID -> `PERMISSION_DENIED`.
