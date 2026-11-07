import test from 'node:test';
import assert from 'node:assert/strict';
import { AgentProfile } from '../src/types/profile';
import { sanitizeNativeStorageId, validateProfileName } from '../src/utils/security';

function mockCreateProfile(name: string, customId?: string): AgentProfile {
  const id = customId || crypto.randomUUID();
  const nativeStorageId = sanitizeNativeStorageId(id);
  const now = Date.now();
  return {
    id,
    name: name.trim(),
    nativeStorageId,
    createdAt: now,
    updatedAt: now,
    lastOpenedAt: now,
  };
}

function mockRenameProfile(profile: AgentProfile, newName: string): AgentProfile {
  return {
    ...profile,
    name: newName.trim(),
    updatedAt: Date.now(),
  };
}

test('Profile Creation: Generates unique UUID and isolated storage ID', () => {
  const p1 = mockCreateProfile('Agent 1');
  const p2 = mockCreateProfile('Agent 2');
  const p3 = mockCreateProfile('Agent 3');

  // Verify non-empty and unique IDs
  assert.notEqual(p1.id, p2.id);
  assert.notEqual(p2.id, p3.id);
  assert.notEqual(p1.id, p3.id);

  // Verify nativeStorageId isolation
  assert.notEqual(p1.nativeStorageId, p2.nativeStorageId);
  assert.notEqual(p2.nativeStorageId, p3.nativeStorageId);
  assert.notEqual(p1.nativeStorageId, p3.nativeStorageId);

  // Verify prefix
  assert.equal(p1.nativeStorageId.startsWith('agent_profile_'), true);
  assert.equal(p2.nativeStorageId.startsWith('agent_profile_'), true);
});

test('Profile Renaming: Preserves UUID and native storage ID (Session Intact)', () => {
  const original = mockCreateProfile('Agent 1');
  const originalStorageId = original.nativeStorageId;
  const originalId = original.id;

  const renamed = mockRenameProfile(original, 'Research Agent');

  // Name changes
  assert.equal(renamed.name, 'Research Agent');
  // Storage ID MUST NOT change
  assert.equal(renamed.nativeStorageId, originalStorageId);
  // Internal UUID MUST NOT change
  assert.equal(renamed.id, originalId);
  // Created at remains unchanged
  assert.equal(renamed.createdAt, original.createdAt);
});

test('Duplicate Names: Still receive isolated, non-overlapping storage keys', () => {
  const duplicate1 = mockCreateProfile('Agent 1');
  const duplicate2 = mockCreateProfile('Agent 1');

  assert.equal(duplicate1.name, duplicate2.name);
  assert.notEqual(duplicate1.id, duplicate2.id);
  assert.notEqual(duplicate1.nativeStorageId, duplicate2.nativeStorageId);
});

test('Profile Input Validation', () => {
  assert.equal(validateProfileName('Work Agent').valid, true);
  assert.equal(validateProfileName('').valid, false);
  assert.equal(validateProfileName('   ').valid, false);
  assert.equal(validateProfileName('x'.repeat(60)).valid, false);
});

