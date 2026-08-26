import { Image } from 'expo-image';

/** DeviantArt mark. `brand` renders the gradient version; any other colour tints the monochrome glyph. */
export function Logo({ size = 24, color }: { size?: number; color?: string }) {
  const brand = !color || color === 'brand';
  return (
    <Image
      source={brand ? require('../../../assets/images/splash-icon.png') : require('../../../assets/images/android-icon-monochrome.png')}
      style={{ width: size, height: size }}
      contentFit="contain"
      tintColor={brand ? undefined : color}
      accessibilityLabel="DeviantArt"
    />
  );
}
