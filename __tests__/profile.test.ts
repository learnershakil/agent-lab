import test from 'node:test';
import assert from 'node:assert/strict';
import { AgentProfile } from '../src/types/profile';
import { sanitizeNativeStorageId, validateProfileName } from '../src/utils/security';

function mockCreateProfile(
  name: string,
  shortDescription?: string,
  avatarUri?: string,
  customId?: string
): AgentProfile {
  const id = customId || crypto.randomUUID();
  const nativeStorageId = sanitizeNativeStorageId(id);
  const now = Date.now();
  return {
    id,
    name: name.trim(),
    shortDescription: shortDescription?.trim() || undefined,
    avatarUri: avatarUri?.trim() || undefined,
    nativeStorageId,
    createdAt: now,
    updatedAt: now,
    lastOpenedAt: now,
  };
}

function mockUpdateProfileDetails(
  profile: AgentProfile,
  updates: { name?: string; shortDescription?: string; avatarUri?: string | null }
): AgentProfile {
  return {
    ...profile,
    name: updates.name !== undefined ? updates.name.trim() : profile.name,
    shortDescription:
      updates.shortDescription !== undefined
        ? updates.shortDescription.trim() || undefined
        : profile.shortDescription,
    avatarUri:
      updates.avatarUri !== undefined
        ? updates.avatarUri?.trim() || undefined
        : profile.avatarUri,
    updatedAt: Date.now(),
  };
}

test('Profile Creation: Generates unique UUID and isolated storage ID', () => {
  const p1 = mockCreateProfile('Agent 1');
  const p2 = mockCreateProfile('Agent 2');
  const p3 = mockCreateProfile('Agent 3');

  assert.notEqual(p1.id, p2.id);
  assert.notEqual(p2.id, p3.id);
  assert.notEqual(p1.nativeStorageId, p2.nativeStorageId);
  assert.notEqual(p2.nativeStorageId, p3.nativeStorageId);
  assert.equal(p1.nativeStorageId.startsWith('agent_profile_'), true);
});

test('Duplicate Names: Still receive isolated, non-overlapping storage keys', () => {
  const d1 = mockCreateProfile('Agent 1');
  const d2 = mockCreateProfile('Agent 1');

  assert.equal(d1.name, d2.name);
  assert.notEqual(d1.id, d2.id);
  assert.notEqual(d1.nativeStorageId, d2.nativeStorageId);
});

test('Profile Input Validation', () => {
  assert.equal(validateProfileName('Work Agent').valid, true);
  assert.equal(validateProfileName('').valid, false);
  assert.equal(validateProfileName('   ').valid, false);
  assert.equal(validateProfileName('x'.repeat(60)).valid, false);
});

test('Profile Metadata: Supports short description and gallery avatar while preserving session ID', () => {
  const p1 = mockCreateProfile(
    'Pegu',
    'Personal AI Assistant | Research',
    'file:///documents/avatar_1.jpg'
  );
  assert.equal(p1.name, 'Pegu');
  assert.equal(p1.shortDescription, 'Personal AI Assistant | Research');
  assert.equal(p1.avatarUri, 'file:///documents/avatar_1.jpg');

  const p2 = mockCreateProfile('Agent 2', '   ', undefined);
  assert.equal(p2.shortDescription, undefined);
  assert.equal(p2.avatarUri, undefined);

  const originalStorageId = p1.nativeStorageId;
  const originalId = p1.id;
  const updated = mockUpdateProfileDetails(p1, {
    name: 'Pegu Prime',
    shortDescription: 'Updated Role',
    avatarUri: '',
  });
  assert.equal(updated.id, originalId);
  assert.equal(updated.nativeStorageId, originalStorageId);
  assert.equal(updated.name, 'Pegu Prime');
  assert.equal(updated.shortDescription, 'Updated Role');
  assert.equal(updated.avatarUri, undefined);
});
