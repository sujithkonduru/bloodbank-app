/**
 * Design tokens for the authentication screens.
 *
 * These values mirror the palette and geometry already used by the login and
 * register screens so that the new recovery screens read as part of the same
 * product rather than a bolt-on.
 */

export const AuthColors = {
  background: '#f8fafc',
  surface: '#ffffff',
  surfaceMuted: '#f1f5f9',
  border: '#e2e8f0',
  borderStrong: '#cbd5e1',

  textPrimary: '#0f172a',
  textSecondary: '#334155',
  textMuted: '#64748b',
  textSubtle: '#94a3b8',

  primary: '#3b82f6',
  primaryPressed: '#2563eb',
  primaryText: '#1d4ed8',
  primarySoft: '#eff6ff',
  primaryBorder: '#bfdbfe',

  success: '#15803d',
  successSoft: '#ecfdf5',
  successBorder: '#a7f3d0',
  successDivider: '#bbf7d0',

  danger: '#dc2626',
  dangerSoft: '#fef2f2',
  dangerBorder: '#fecaca',

  warning: '#b45309',
  warningSoft: '#fffbeb',
  warningBorder: '#fde68a',

  disabled: '#93c5fd',
} as const;

export const AuthRadius = {
  field: 10,
  control: 12,
  panel: 12,
} as const;

export const AuthSpacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const AuthLayout = {
  maxContentWidth: 480,
  controlHeight: 52,
  iconButtonSize: 44,
} as const;
