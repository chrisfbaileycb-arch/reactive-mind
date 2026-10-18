/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Security TDD specification verifying that all 12 "Dirty Dozen" adversarial payloads
 * are rejected with PERMISSION_DENIED by firestore.rules.
 */

export interface DirtyDozenTestCase {
  id: number;
  name: string;
  authUid: string | null;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  payload?: Record<string, unknown>;
  expectedResult: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_SECURITY_TESTS: DirtyDozenTestCase[] = [
  {
    id: 1,
    name: 'Unauthenticated Workspace Read/Write',
    authUid: null,
    operation: 'create',
    path: '/workspaces/ws_alpha',
    payload: {
      name: 'Alpha Workspace',
      ownerId: 'anon',
      formation: 'clusters',
      explosionLevel: 0.3,
    },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Cross-Tenant Workspace Spoofing (ownerId mismatch)',
    authUid: 'user_A',
    operation: 'create',
    path: '/workspaces/ws_alpha',
    payload: {
      name: 'Alpha Workspace',
      ownerId: 'user_B',
      formation: 'clusters',
      explosionLevel: 0.3,
    },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Shadow Field Injection on Workspace Create',
    authUid: 'user_A',
    operation: 'create',
    path: '/workspaces/ws_alpha',
    payload: {
      name: 'Alpha Workspace',
      ownerId: 'user_A',
      formation: 'clusters',
      explosionLevel: 0.3,
      isSuperAdmin: true,
    },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Immutable ownerId Hijack on Workspace Update',
    authUid: 'user_A',
    operation: 'update',
    path: '/workspaces/ws_alpha',
    payload: {
      ownerId: 'user_B',
    },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Client-Spoofed createdAt Timestamp',
    authUid: 'user_A',
    operation: 'create',
    path: '/workspaces/ws_alpha',
    payload: {
      name: 'Alpha Workspace',
      ownerId: 'user_A',
      formation: 'clusters',
      explosionLevel: 0.3,
      createdAt: '1999-01-01T00:00:00Z',
    },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'ID Poisoning Attack with Invalid Characters',
    authUid: 'user_A',
    operation: 'create',
    path: '/workspaces/ws_alpha/nodes/invalid$id!@#',
    payload: {
      workspaceId: 'ws_alpha',
      ownerId: 'user_A',
      title: 'Node',
    },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Orphaned Subcollection Write to Unowned Workspace',
    authUid: 'user_A',
    operation: 'create',
    path: '/workspaces/ws_owned_by_B/nodes/node_1',
    payload: {
      workspaceId: 'ws_owned_by_B',
      ownerId: 'user_A',
      title: 'Injected Node',
    },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Cross-Tenant Subcollection List Scraping',
    authUid: 'user_B',
    operation: 'list',
    path: '/workspaces/ws_alpha/nodes',
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Denial-of-Wallet Oversized Content String (> 5000 chars)',
    authUid: 'user_A',
    operation: 'create',
    path: '/workspaces/ws_alpha/nodes/node_oversized',
    payload: {
      workspaceId: 'ws_alpha',
      ownerId: 'user_A',
      title: 'Huge Node',
      content: 'X'.repeat(6000),
    },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Invalid Enum Value Injection on Formation',
    authUid: 'user_A',
    operation: 'update',
    path: '/workspaces/ws_alpha',
    payload: {
      formation: 'arbitrary_untrusted_mode',
    },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Immutable createdAt Mutation on Node Update',
    authUid: 'user_A',
    operation: 'update',
    path: '/workspaces/ws_alpha/nodes/node_1',
    payload: {
      title: 'Updated Title',
      createdAt: '2020-01-01T00:00:00Z',
    },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Workspace ID Mismatch in Subcollection Document',
    authUid: 'user_A',
    operation: 'create',
    path: '/workspaces/ws_alpha/categories/cat_1',
    payload: {
      workspaceId: 'ws_different',
      ownerId: 'user_A',
      name: 'Work',
    },
    expectedResult: 'PERMISSION_DENIED',
  },
];
