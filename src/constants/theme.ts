import { Platform } from 'react-native';

export const Theme = {
  colors: {
    background: '#0A0A0D',
    surface: '#141418',
    surfaceElevated: '#1E1A18',
    surfaceBorder: '#2C221E',
    surfaceBorderActive: '#F97316',

    primary: '#F97316',
    primaryHover: '#EA580C',
    primaryLight: '#FB923C',
    primaryBg: 'rgba(249, 115, 22, 0.14)',
    primaryBorder: 'rgba(249, 115, 22, 0.35)',
    accent: '#FFFFFF',

    text: '#FFFFFF',
    textSecondary: '#A1A1AA',
    textMuted: '#71717A',

    success: '#22C55E',
    successBg: 'rgba(34, 197, 94, 0.14)',
    successBorder: 'rgba(34, 197, 94, 0.35)',

    danger: '#EF4444',
    dangerBg: 'rgba(239, 68, 68, 0.14)',
    dangerBorder: 'rgba(239, 68, 68, 0.35)',

    warning: '#F59E0B',
    warningBg: 'rgba(245, 158, 11, 0.14)',
    warningBorder: 'rgba(245, 158, 11, 0.35)',

    overlay: 'rgba(0, 0, 0, 0.8)',
  },
  gradients: {
    hero: ['#0D0605', '#5C1B09', '#BD3D0E', '#EA580C'] as const,
    banner: ['#1A0B07', '#7C260D', '#EA580C'] as const,
    button: ['#FB923C', '#EA580C'] as const,
  },
  borderRadius: {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 24,
    full: 9999,
  },
  spacing: {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 20,
    xxl: 24,
    xxxl: 32,
  },
  fonts: Platform.select({
    ios: {
      sans: 'system-ui',
      mono: 'ui-monospace',
    },
    default: {
      sans: 'normal',
      mono: 'monospace',
    },
  }),
};

export const AVATAR_COLORS = [
  { bg: 'rgba(249, 115, 22, 0.18)', text: '#FB923C', border: 'rgba(249, 115, 22, 0.45)' },
  { bg: 'rgba(234, 88, 12, 0.18)', text: '#FDBA74', border: 'rgba(234, 88, 12, 0.45)' },
  { bg: 'rgba(245, 158, 11, 0.18)', text: '#FCD34D', border: 'rgba(245, 158, 11, 0.45)' },
  { bg: 'rgba(239, 68, 68, 0.16)', text: '#FCA5A5', border: 'rgba(239, 68, 68, 0.4)' },
  { bg: 'rgba(255, 255, 255, 0.1)', text: '#F4F4F5', border: 'rgba(255, 255, 255, 0.25)' },
];

export function getAvatarColor(id: string) {
  let hash = 0;
  for (let i = 0; i < id.length; i++) {
    hash = (hash << 5) - hash + id.charCodeAt(i);
    hash |= 0;
  }
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}
