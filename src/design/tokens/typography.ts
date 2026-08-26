import { Platform, type TextStyle } from 'react-native';

/** The site's Devious Sans is proprietary and woff2-only, so the system face carries the same scale and weights. */
export const fontFamily = Platform.select({ ios: 'System', android: 'sans-serif', default: 'System' });

export type TypeVariant = 'display' | 'heading' | 'title' | 'bodyLarge' | 'body' | 'small' | 'caption' | 'mono';

export const typeScale: Record<TypeVariant, TextStyle> = {
  display: { fontSize: 26, lineHeight: 32, fontWeight: '700' },
  heading: { fontSize: 22, lineHeight: 28, fontWeight: '700' },
  title: { fontSize: 18, lineHeight: 24, fontWeight: '700' },
  bodyLarge: { fontSize: 16, lineHeight: 22, fontWeight: '400' },
  body: { fontSize: 14, lineHeight: 20, fontWeight: '400' },
  small: { fontSize: 13, lineHeight: 18, fontWeight: '400' },
  caption: { fontSize: 12, lineHeight: 16, fontWeight: '400' },
  mono: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '400',
    fontFamily: Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' }),
  },
};
