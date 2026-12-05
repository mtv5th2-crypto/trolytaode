# Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Default Deny:** Every unmatched path is denied (`allow read, write: if false`).
2. **Verified Identity:** All reads and writes require `request.auth != null && request.auth.token.email_verified == true`.
3. **PII Isolation:** `teacherAccounts` documents contain PII (`email`, `phone`, `fullName`) and `passwordHash`. Only the owning verified teacher (`ownerUid == request.auth.uid` or `emailLower == request.auth.token.email.lower()`) or a verified administrator (`isAdmin()`) may `get` or `list` them.
4. **Admin-Only Provisioning & Deletion:** Only verified administrators may create or delete `teacherAccounts` documents, and root admin accounts (`isRoot == true`) can never be deleted.
5. **Privilege Escalation Prevention:** Non-admin teachers can never alter `role`, `isActive`, `isRoot`, `email`, `emailLower`, `username`, `usernameLower`, `id`, `createdAt`, or `createdByUid`.
6. **Temporal Integrity & Immutability:** `createdAt` and `updatedAt` must equal `request.time` on creation; `updatedAt` must equal `request.time` on updates; `id`, `createdAt`, and `createdByUid` are immutable.
7. **Deactivated Account Locking:** Accounts with `isActive == false` are locked from self-updates; only an admin can re-activate or modify them.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated List:** Anonymous client queries `/teacherAccounts` -> `PERMISSION_DENIED`.
2. **Spoofed Unverified Admin Email:** Token has `email: "mtv5th2@gmail.com"` with `email_verified: false` -> `PERMISSION_DENIED`.
3. **Cross-Teacher PII Read:** Verified Teacher A reads Teacher B's `/teacherAccounts/USR-TCH-B` -> `PERMISSION_DENIED`.
4. **Blanket Collection Scrape:** Verified Teacher A executes unfiltered `list` on `/teacherAccounts` -> `PERMISSION_DENIED`.
5. **Self-Role Escalation:** Verified Teacher A updates own account `{ role: "admin" }` -> `PERMISSION_DENIED`.
6. **Shadow / Ghost Field Injection:** Admin or Teacher sends `{ ...validPayload, isSuperAdmin: true }` -> `PERMISSION_DENIED`.
7. **ID Poisoning (1.5KB Document ID):** Creating `/teacherAccounts/<1500-char-id>` -> `PERMISSION_DENIED`.
8. **Value Poisoning (Oversized String):** Updating `fullName` with a 500-char string (`> 120`) -> `PERMISSION_DENIED`.
9. **Client-Forged Timestamp:** Creating account with client `createdAt` not matching `request.time` -> `PERMISSION_DENIED`.
10. **Immortal Field Tampering:** Updating `createdByUid` or `createdAt` on an existing account -> `PERMISSION_DENIED`.
11. **Deactivated Teacher Self-Reactivation:** Inactive teacher (`isActive: false`) updates `{ isActive: true }` or `{ fullName: "Hacked" }` -> `PERMISSION_DENIED`.
12. **Root Admin Deletion:** Admin attempts to delete `/teacherAccounts/USR-ADMIN-01` where `isRoot == true` -> `PERMISSION_DENIED`.
