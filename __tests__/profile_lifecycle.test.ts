import test from 'node:test';
import assert from 'node:assert/strict';
import { AgentProfile } from '../src/types/profile';
import { sanitizeNativeStorageId, validateProfileName } from '../src/utils/security';

test('Profile Lifecycle: Unique ID and Non-Overlapping Storage Keys', () => {
  const profileAId = 'a1111111-2222-3333-4444-555555555555';
  const profileBId = 'b1111111-2222-3333-4444-555555555555';

  const profileA: AgentProfile = {
    id: profileAId,
    name: 'Agent 1',
    nativeStorageId: sanitizeNativeStorageId(profileAId),
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };

  const profileB: AgentProfile = {
    id: profileBId,
    name: 'Agent 2',
    nativeStorageId: sanitizeNativeStorageId(profileBId),
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };

  // Must not collide
  assert.notEqual(profileA.id, profileB.id);
  assert.notEqual(profileA.nativeStorageId, profileB.nativeStorageId);
  assert.equal(profileA.nativeStorageId, 'agent_profile_a1111111_2222_3333_4444_555555555555');
  assert.equal(profileB.nativeStorageId, 'agent_profile_b1111111_2222_3333_4444_555555555555');
});

test('Profile Lifecycle: Renaming preserves internal ID and nativeStorageId', () => {
  const originalId = 'c1111111-2222-3333-4444-555555555555';
  const profile: AgentProfile = {
    id: originalId,
    name: 'Agent 1',
    nativeStorageId: sanitizeNativeStorageId(originalId),
    createdAt: 1000,
    updatedAt: 1000,
  };

  // User renames to "Research Specialist"
  const renamedName = 'Research Specialist';
  const renamedProfile: AgentProfile = {
    ...profile,
    name: renamedName,
    updatedAt: 2000,
  };

  assert.equal(renamedProfile.name, 'Research Specialist');
  assert.equal(renamedProfile.id, originalId);
  assert.equal(renamedProfile.nativeStorageId, profile.nativeStorageId);
  // Session storage ID remains identical so Muse.ai login cookies are NOT reset!
});

test('Profile Lifecycle: Independent Deletion does not mutate peer profiles', () => {
  const p1: AgentProfile = {
    id: 'id-1',
    name: 'Agent 1',
    nativeStorageId: 'agent_profile_id_1',
    createdAt: 100,
    updatedAt: 100,
  };
  const p2: AgentProfile = {
    id: 'id-2',
    name: 'Agent 2',
    nativeStorageId: 'agent_profile_id_2',
    createdAt: 200,
    updatedAt: 200,
  };

  let profileList = [p1, p2];

  // Delete Agent 2
  profileList = profileList.filter((p) => p.id !== 'id-2');

  assert.equal(profileList.length, 1);
  assert.equal(profileList[0].id, 'id-1');
  assert.equal(profileList[0].name, 'Agent 1');
  assert.equal(profileList[0].nativeStorageId, 'agent_profile_id_1');
});

test('Profile Lifecycle: Input validation edge cases', () => {
  assert.equal(validateProfileName('').valid, false);
  assert.equal(validateProfileName('   ').valid, false);
  assert.equal(validateProfileName('Agent 99').valid, true);
  assert.equal(validateProfileName('Super Long Agent Name Exceeding Fifty Characters Test Boundary Condition').valid, false);
});
