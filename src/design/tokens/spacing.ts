export const space = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  /** Page gutter, matching the site's 16px mobile margin. */
  gutter: 16,
} as const;

export const radius = {
  xs: 2,
  sm: 4,
  md: 8,
  lg: 16,
  full: 999,
} as const;

export const hitSlop = { top: 8, bottom: 8, left: 8, right: 8 } as const;
