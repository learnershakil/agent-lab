/**
 * Security and domain policy utilities for Agents Lab.
 * Restricts top-level navigation to the configured agent target domain and verified OAuth login providers.
 */

export const DEFAULT_AGENT_URL = 'https://muse.ai';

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
 * Normalizes a user-supplied agent URL, ensuring an http/https scheme and valid host.
 */
export function normalizeAgentUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    throw new Error('Target URL cannot be empty');
  }
  const hasExplicitScheme = /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed);
  const withScheme = hasExplicitScheme ? trimmed : `https://${trimmed}`;
  let parsed: URL;
  try {
    parsed = new URL(withScheme);
  } catch {
    throw new Error('Please enter a valid web URL (e.g. https://muse.ai)');
  }
  if ((parsed.protocol !== 'http:' && parsed.protocol !== 'https:') || !parsed.hostname) {
    throw new Error('Only HTTP/HTTPS URLs are supported');
  }
  return parsed.toString().replace(/\/$/, '');
}

/**
 * Extracts the root-comparable hostname (strips www. for base matching) from a URL.
 */
export function extractAllowedHostsForUrl(targetUrl: string): string[] {
  try {
    const host = new URL(normalizeAgentUrl(targetUrl)).hostname.toLowerCase();
    const base = host.startsWith('www.') ? host.slice(4) : host;
    return base !== host ? [host, base] : [host];
  } catch {
    return [];
  }
}

/**
 * Validates whether a given URL or host is permitted by Strict agent sandbox policy.
 */
export function isAllowedDomain(inputUrlOrHost: string, extraAllowedHosts: string[] = []): boolean {
  if (!inputUrlOrHost || typeof inputUrlOrHost !== 'string') {
    return false;
  }

  let host = inputUrlOrHost.trim().toLowerCase();
  try {
    if (host.startsWith('http://') || host.startsWith('https://')) {
      host = new URL(host).hostname.toLowerCase();
    }
  } catch {
    // Ignore parse error; treat input as raw hostname
  }

  if (host.includes(':')) {
    host = host.split(':')[0];
  }
  if (!host) return false;

  const allowedList = [...ALLOWED_MUSE_DOMAINS, ...ALLOWED_OAUTH_PROVIDERS, ...extraAllowedHosts];
  return allowedList.some((d) => {
    const domain = d.toLowerCase();
    return host === domain || host.endsWith(`.${domain}`);
  });
}

/**
 * Generates a safe, unique native storage profile identifier from a UUID.
 * Strips hyphens and slashes to comply with AndroidX ProfileStore requirements.
 */
export function sanitizeNativeStorageId(rawId: string): string {
  if (!rawId) return 'agent_profile_default';
  if (rawId.startsWith('agent_profile_')) {
    return rawId.replace(/[^a-zA-Z0-9_]/g, '_');
  }
  return `agent_profile_${rawId.replace(/[^a-zA-Z0-9]/g, '_')}`;
}

export function validateProfileName(name: string): { valid: boolean; error?: string } {
  const trimmed = name.trim();
  if (!trimmed) return { valid: false, error: 'Profile name cannot be empty' };
  if (trimmed.length > 40) return { valid: false, error: 'Profile name cannot exceed 40 characters' };
  return { valid: true };
}
