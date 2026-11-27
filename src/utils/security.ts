/**
 * Security and domain policy utilities for Agents Lab.
 * Agents Lab is strictly restricted to Muse.ai and verified OAuth login identity providers.
 */

export const ALLOWED_MUSE_DOMAINS = [
  'muse.ai',
  'www.muse.ai',
  'auth.muse.ai',
  'app.muse.ai',
  'api.muse.ai',
];

export const ALLOWED_OAUTH_PROVIDERS = [
  'accounts.google.com',
  'accounts.youtube.com',
  'appleid.apple.com',
  'github.com',
  'login.microsoftonline.com',
  'auth.meta.com',
  'meta.com',
  'meta.ai',
  'facebook.com',
  'instagram.com',
];

/**
 * Validates whether a given URL or host is permitted by Agents Lab security policy.
 */
export function isAllowedDomain(inputUrlOrHost: string): boolean {
  if (!inputUrlOrHost || typeof inputUrlOrHost !== 'string') {
    return false;
  }

  let host = inputUrlOrHost.trim().toLowerCase();

  // If a full URL was passed, extract hostname
  try {
    if (host.startsWith('http://') || host.startsWith('https://')) {
      const parsed = new URL(host);
      host = parsed.hostname.toLowerCase();
    }
  } catch {
    // If URL parsing fails, continue checking host string
  }

  // Strip port if present (e.g. muse.ai:443)
  if (host.includes(':')) {
    host = host.split(':')[0];
  }

  // 1. Direct or subdomain of muse.ai
  if (host === 'muse.ai' || host.endsWith('.muse.ai')) {
    return true;
  }

  // 2. Verified OAuth providers
  for (const oauth of ALLOWED_OAUTH_PROVIDERS) {
    if (host === oauth || host.endsWith(`.${oauth}`)) {
      return true;
    }
  }

  return false;
}

/**
 * Derives a sanitized, collision-free native storage identifier from a UUID.
 * Conforms to AndroidX WebKit profile name requirements (no '/' or '\0').
 */
export function sanitizeNativeStorageId(rawId: string): string {
  const sanitized = rawId.replace(/[^a-zA-Z0-9]/g, '_');
  if (sanitized.startsWith('agent_profile_')) {
    return sanitized;
  }
  return `agent_profile_${sanitized}`;
}

/**
 * Validates profile name input.
 */
export function validateProfileName(name: string): { valid: boolean; error?: string } {
  const trimmed = name?.trim();
  if (!trimmed) {
    return { valid: false, error: 'Profile name cannot be empty.' };
  }
  if (trimmed.length > 50) {
    return { valid: false, error: 'Profile name cannot exceed 50 characters.' };
  }
  return { valid: true };
}
