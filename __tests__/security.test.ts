import test from 'node:test';
import assert from 'node:assert/strict';
import {
  extractAllowedHostsForUrl,
  isAllowedDomain,
  normalizeAgentUrl,
  sanitizeNativeStorageId,
  validateProfileName,
} from '../src/utils/security';

test('Security Domain Whitelist: allows muse.ai and subdomains', () => {
  assert.equal(isAllowedDomain('muse.ai'), true);
  assert.equal(isAllowedDomain('www.muse.ai'), true);
  assert.equal(isAllowedDomain('auth.muse.ai'), true);
  assert.equal(isAllowedDomain('https://muse.ai/login'), true);
});

test('Security Domain Whitelist: allows verified OAuth login providers', () => {
  assert.equal(isAllowedDomain('accounts.google.com'), true);
  assert.equal(isAllowedDomain('appleid.apple.com'), true);
  assert.equal(isAllowedDomain('github.com'), true);
  assert.equal(isAllowedDomain('auth.meta.com'), true);
  assert.equal(isAllowedDomain('www.facebook.com'), true);
  assert.equal(isAllowedDomain('weblink.instagram.com'), true);
});

test('Security Domain Whitelist: allows dynamic custom target URL hosts', () => {
  const customHosts = extractAllowedHostsForUrl('chatgpt.com');
  assert.deepEqual(customHosts, ['chatgpt.com']);
  assert.equal(isAllowedDomain('https://chatgpt.com/chat', customHosts), true);
  assert.equal(isAllowedDomain('https://auth.chatgpt.com', customHosts), true);
  assert.equal(isAllowedDomain('evil.com', customHosts), false);
});

test('Security Domain Whitelist: blocks unrelated websites and phishing attempts', () => {
  assert.equal(isAllowedDomain('google.com'), false);
  assert.equal(isAllowedDomain('twitter.com'), false);
  assert.equal(isAllowedDomain('amazon.com'), false);
  assert.equal(isAllowedDomain('muse.ai.evil-attacker.com'), false);
  assert.equal(isAllowedDomain('https://phishing-muse.ai/login'), false);
  assert.equal(isAllowedDomain(''), false);
});

test('Normalize Agent URL: handles missing schemes and rejects invalid URLs', () => {
  assert.equal(normalizeAgentUrl('muse.ai'), 'https://muse.ai');
  assert.equal(normalizeAgentUrl('https://claude.ai/'), 'https://claude.ai');
  assert.throws(() => normalizeAgentUrl(''));
  assert.throws(() => normalizeAgentUrl('ftp://example.com'));
});

test('Sanitize Native Storage ID: produces valid AndroidX Profile names', () => {
  const uuid1 = 'd7e3f816-1234-5678-90ab-cdef12345678';
  const sanitized1 = sanitizeNativeStorageId(uuid1);
  assert.equal(sanitized1, 'agent_profile_d7e3f816_1234_5678_90ab_cdef12345678');
  assert.equal(sanitized1.includes('/'), false);
  assert.equal(sanitized1.includes('\0'), false);
  assert.equal(sanitizeNativeStorageId('agent_profile_custom_key'), 'agent_profile_custom_key');
});

test('Validate Profile Name', () => {
  assert.equal(validateProfileName('Agent 1').valid, true);
  assert.equal(validateProfileName('   ').valid, false);
  assert.equal(validateProfileName('').valid, false);
  assert.equal(validateProfileName('a'.repeat(51)).valid, false);
});
