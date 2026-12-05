/**
 * Security Rules Verification Suite for the "Dirty Dozen" adversarial payloads.
 * Mirrors the exact invariants enforced by firestore.rules and firebase-blueprint.json.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  auth: { uid: string; email: string; email_verified: boolean } | null;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_PAYLOADS: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Unauthenticated List on teacherAccounts',
    operation: 'list',
    path: '/teacherAccounts',
    auth: null,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Unverified Admin Email Spoofing',
    operation: 'list',
    path: '/teacherAccounts',
    auth: { uid: 'spoof-uid', email: 'mtv5th2@gmail.com', email_verified: false },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Cross-Teacher PII Get',
    operation: 'get',
    path: '/teacherAccounts/USR-TCH-B',
    auth: { uid: 'uid-teacher-a', email: 'teachera@school.edu.vn', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Blanket Collection List by Non-Admin',
    operation: 'list',
    path: '/teacherAccounts',
    auth: { uid: 'uid-teacher-a', email: 'teachera@school.edu.vn', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Teacher Self-Escalation to Admin Role',
    operation: 'update',
    path: '/teacherAccounts/USR-TCH-A',
    auth: { uid: 'uid-teacher-a', email: 'teachera@school.edu.vn', email_verified: true },
    payload: { role: 'admin' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Shadow Ghost Field Injection',
    operation: 'create',
    path: '/teacherAccounts/USR-TCH-NEW',
    auth: { uid: 'uid-admin', email: 'mtv5th2@gmail.com', email_verified: true },
    payload: { id: 'USR-TCH-NEW', isSuperAdmin: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Path Variable ID Poisoning (>128 chars)',
    operation: 'create',
    path: `/teacherAccounts/${'A'.repeat(200)}`,
    auth: { uid: 'uid-admin', email: 'mtv5th2@gmail.com', email_verified: true },
    payload: { id: 'A'.repeat(200) },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Value Poisoning (Oversized fullName > 120 chars)',
    operation: 'update',
    path: '/teacherAccounts/USR-TCH-A',
    auth: { uid: 'uid-teacher-a', email: 'teachera@school.edu.vn', email_verified: true },
    payload: { fullName: 'X'.repeat(500) },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Client-Forged createdAt Timestamp',
    operation: 'create',
    path: '/teacherAccounts/USR-TCH-TS',
    auth: { uid: 'uid-admin', email: 'mtv5th2@gmail.com', email_verified: true },
    payload: { createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Immortal Field Tampering (createdByUid)',
    operation: 'update',
    path: '/teacherAccounts/USR-TCH-A',
    auth: { uid: 'uid-admin', email: 'mtv5th2@gmail.com', email_verified: true },
    payload: { createdByUid: 'attacker-uid' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Deactivated Teacher Self-Reactivation',
    operation: 'update',
    path: '/teacherAccounts/USR-TCH-LOCKED',
    auth: { uid: 'uid-locked', email: 'locked@school.edu.vn', email_verified: true },
    payload: { isActive: true, fullName: 'Unlocked' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Root Admin Account Deletion',
    operation: 'delete',
    path: '/teacherAccounts/USR-ADMIN-01',
    auth: { uid: 'uid-admin', email: 'mtv5th2@gmail.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
];
