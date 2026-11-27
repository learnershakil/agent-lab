import test from 'node:test';
import assert from 'node:assert/strict';
import { isAllowedDomain, sanitizeNativeStorageId, validateProfileName } from '../src/utils/security';

test('Security Domain Whitelist: allows muse.ai and subdomains', () => {
  assert.equal(isAllowedDomain('muse.ai'), true);
  assert.equal(isAllowedDomain('www.muse.ai'), true);
  assert.equal(isAllowedDomain('auth.muse.ai'), true);
  assert.equal(isAllowedDomain('app.muse.ai'), true);
  assert.equal(isAllowedDomain('https://muse.ai/login'), true);
  assert.equal(isAllowedDomain('https://www.muse.ai/dashboard?ref=test'), true);
});

test('Security Domain Whitelist: allows verified OAuth login providers', () => {
  assert.equal(isAllowedDomain('accounts.google.com'), true);
  assert.equal(isAllowedDomain('https://accounts.google.com/o/oauth2/auth'), true);
  assert.equal(isAllowedDomain('appleid.apple.com'), true);
  assert.equal(isAllowedDomain('https://appleid.apple.com/auth/authorize'), true);
  assert.equal(isAllowedDomain('github.com'), true);
  assert.equal(isAllowedDomain('https://github.com/login/oauth/authorize'), true);
  assert.equal(isAllowedDomain('auth.meta.com'), true);
  assert.equal(isAllowedDomain('https://auth.meta.com'), true);
  assert.equal(isAllowedDomain('facebook.com'), true);
  assert.equal(isAllowedDomain('www.facebook.com'), true);
  assert.equal(isAllowedDomain('instagram.com'), true);
  assert.equal(isAllowedDomain('www.instagram.com'), true);
  assert.equal(isAllowedDomain('weblink.instagram.com'), true);
  assert.equal(isAllowedDomain('https://weblink.instagram.com/?dl_source=weblink'), true);
});

test('Security Domain Whitelist: blocks unrelated websites and phishing attempts', () => {
  assert.equal(isAllowedDomain('google.com'), false);
  assert.equal(isAllowedDomain('twitter.com'), false);
  assert.equal(isAllowedDomain('amazon.com'), false);
  assert.equal(isAllowedDomain('evil.com'), false);
  assert.equal(isAllowedDomain('muse.ai.evil-attacker.com'), false);
  assert.equal(isAllowedDomain('https://phishing-muse.ai/login'), false);
  assert.equal(isAllowedDomain(''), false);
});

test('Sanitize Native Storage ID: produces valid AndroidX Profile names', () => {
  const uuid1 = 'd7e3f816-1234-5678-90ab-cdef12345678';
  const sanitized1 = sanitizeNativeStorageId(uuid1);
  assert.equal(sanitized1, 'agent_profile_d7e3f816_1234_5678_90ab_cdef12345678');
  assert.equal(sanitized1.includes('/'), false);
  assert.equal(sanitized1.includes('\0'), false);

  // If already prefixed
  const existing = 'agent_profile_custom_key';
  assert.equal(sanitizeNativeStorageId(existing), 'agent_profile_custom_key');
});

test('Validate Profile Name', () => {
  assert.equal(validateProfileName('Agent 1').valid, true);
  assert.equal(validateProfileName('   ').valid, false);
  assert.equal(validateProfileName('').valid, false);
  assert.equal(validateProfileName('a'.repeat(51)).valid, false);
});
