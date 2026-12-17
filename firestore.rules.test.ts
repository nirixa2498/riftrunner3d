/**
 * Security Rules Specification Verification Matrix for Rift Runner 3D Cloud Sync.
 * Documents expected assertions against DRAFT_firestore.rules / firestore.rules.
 */

export interface SecurityTestCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  authUid: string | null;
  emailVerified: boolean;
  expected: 'ALLOW' | 'PERMISSION_DENIED';
}

export const SECURITY_TEST_CASES: SecurityTestCase[] = [
  {
    id: 1,
    name: 'Unauthenticated read on cloudSaves denied',
    operation: 'get',
    path: '/users/alice/cloudSaves/primary',
    authUid: null,
    emailVerified: false,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Cross-user PII read on /users/{userId} denied',
    operation: 'get',
    path: '/users/alice',
    authUid: 'bob',
    emailVerified: true,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Cross-user write on cloudSaves denied',
    operation: 'create',
    path: '/users/alice/cloudSaves/primary',
    authUid: 'bob',
    emailVerified: true,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Unverified email user profile write denied',
    operation: 'create',
    path: '/users/alice',
    authUid: 'alice',
    emailVerified: false,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Spoofed ownerId in cloudSaves denied',
    operation: 'create',
    path: '/users/alice/cloudSaves/primary',
    authUid: 'alice',
    emailVerified: true,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Orphaned cloudSaves without parent /users/{userId} denied',
    operation: 'create',
    path: '/users/alice/cloudSaves/primary',
    authUid: 'alice',
    emailVerified: true,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Shadow ghost field on user profile create denied',
    operation: 'create',
    path: '/users/alice',
    authUid: 'alice',
    emailVerified: true,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Shadow ghost field on cloudSaves update denied',
    operation: 'update',
    path: '/users/alice/cloudSaves/primary',
    authUid: 'alice',
    emailVerified: true,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Mutating immutable createdAt or ownerId denied',
    operation: 'update',
    path: '/users/alice/cloudSaves/primary',
    authUid: 'alice',
    emailVerified: true,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Client-forged timestamp (non-request.time) denied',
    operation: 'update',
    path: '/users/alice/cloudSaves/primary',
    authUid: 'alice',
    emailVerified: true,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Oversized string or negative currency poisoning denied',
    operation: 'update',
    path: '/users/alice/cloudSaves/primary',
    authUid: 'alice',
    emailVerified: true,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Blanket list query on /users collection denied',
    operation: 'list',
    path: '/users',
    authUid: 'bob',
    emailVerified: true,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 13,
    name: 'Owner verified profile create & primary cloud save sync allowed',
    operation: 'create',
    path: '/users/alice/cloudSaves/primary',
    authUid: 'alice',
    emailVerified: true,
    expected: 'ALLOW',
  },
];
