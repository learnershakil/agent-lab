import test from 'node:test';
import assert from 'node:assert/strict';
import { AgentProfile } from '../src/types/profile';
import { sanitizeNativeStorageId, validateProfileName } from '../src/utils/security';

function mockCreateProfile(
  name: string,
  shortDescription?: string,
  description?: string,
  customId?: string
): AgentProfile {
  const id = customId || crypto.randomUUID();
  const nativeStorageId = sanitizeNativeStorageId(id);
  const now = Date.now();
  return {
    id,
    name: name.trim(),
    shortDescription: shortDescription?.trim() || undefined,
    description: description?.trim() || undefined,
    nativeStorageId,
    createdAt: now,
    updatedAt: now,
    lastOpenedAt: now,
  };
}

function mockUpdateProfileDetails(
  profile: AgentProfile,
  updates: { name?: string; shortDescription?: string; description?: string }
): AgentProfile {
  return {
    ...profile,
    name: updates.name !== undefined ? updates.name.trim() : profile.name,
    shortDescription: updates.shortDescription !== undefined ? (updates.shortDescription.trim() || undefined) : profile.shortDescription,
    description: updates.description !== undefined ? (updates.description.trim() || undefined) : profile.description,
    updatedAt: Date.now(),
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

test('Profile Descriptions: Supports optional short & normal descriptions', () => {
  // Creation with descriptions
  const p1 = mockCreateProfile(
    'Pegu',
    'Personal AI Assistant | Research & Management',
    'Handles daily task delegation and research workflows.'
  );
  assert.equal(p1.name, 'Pegu');
  assert.equal(p1.shortDescription, 'Personal AI Assistant | Research & Management');
  assert.equal(p1.description, 'Handles daily task delegation and research workflows.');

  // Creation with empty descriptions
  const p2 = mockCreateProfile('Agent 2', '', '   ');
  assert.equal(p2.shortDescription, undefined);
  assert.equal(p2.description, undefined);

  // Updating descriptions preserves UUID and nativeStorageId
  const originalStorageId = p1.nativeStorageId;
  const originalId = p1.id;
  const updated = mockUpdateProfileDetails(p1, {
    shortDescription: 'Updated Role',
    description: 'Updated detailed instructions',
  });
  assert.equal(updated.id, originalId);
  assert.equal(updated.nativeStorageId, originalStorageId);
  assert.equal(updated.shortDescription, 'Updated Role');
  assert.equal(updated.description, 'Updated detailed instructions');
});

test('Profile Descriptions: Accepts continuous long text (100+ characters) without corruption', () => {
  const longShortDesc = 'Lead Research Assistant for Autonomous Agent Systems and Continuous Cloud Monitoring Workflows 2026';
  const longDetailedDesc = 'This agent is designated for multi-account management in Muse.ai. '.repeat(5); // ~325 chars

  assert.ok(longShortDesc.length >= 90);
  assert.ok(longDetailedDesc.length >= 300);

  const profile = mockCreateProfile('Pegu Long', longShortDesc, longDetailedDesc.trim());
  assert.equal(profile.name, 'Pegu Long');
  assert.equal(profile.shortDescription, longShortDesc);
  assert.equal(profile.description, longDetailedDesc.trim());

  // Update with continuous keystrokes
  let simulatedTyping = '';
  for (let i = 0; i < 120; i++) {
    simulatedTyping += String.fromCharCode(65 + (i % 26));
  }
  const updated = mockUpdateProfileDetails(profile, { description: simulatedTyping });
  assert.equal(updated.description, simulatedTyping);
  assert.equal(updated.description?.length, 120);
});

