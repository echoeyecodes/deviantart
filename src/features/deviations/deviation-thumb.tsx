import { memo } from 'react';
import { StyleSheet, useWindowDimensions } from 'react-native';

import { Pressable } from '@/design/components/pressable';
import { radius } from '@/design/tokens/spacing';
import type { Deviation } from '@/sdk/types';

import { DeviationImage } from './deviation-image';
import { useOpenDeviation } from './deviation-navigation';

export interface DeviationThumbProps {
  deviation: Deviation;
  size: number;
  height?: number;
}

/** Square thumbnail for strips and grids. */
export const DeviationThumb = memo(function DeviationThumb({ deviation, size, height }: DeviationThumbProps) {
  const { scale } = useWindowDimensions();
  const openDeviation = useOpenDeviation();
  return (
    <Pressable
      onPress={() => openDeviation(deviation)}
      pressScale={0.96}
      style={styles.thumb}
      accessibilityRole="imagebutton"
      accessibilityLabel={deviation.title}
    >
      <DeviationImage deviation={deviation} width={size} height={height ?? size} scale={scale} borderRadius={radius.sm} priority="low" />
    </Pressable>
  );
});

const styles = StyleSheet.create({
  thumb: { borderRadius: radius.sm, overflow: 'hidden' },
});
