import { memo, type ReactNode } from 'react';
import { StyleSheet } from 'react-native';

import { Text, type TextProps } from '@/design/components/text';
import { htmlToSegments, type Segment } from '@/lib/html-segments';
import { useOpenLink } from '@/lib/links';

export interface HtmlTextProps extends Omit<TextProps, 'children'> {
  html: string;
}

export const HtmlText = memo(function HtmlText({ html, ...rest }: HtmlTextProps) {
  const openLink = useOpenLink();
  const segments = htmlToSegments(html);
  const trimmed = trimBreaks(segments);
  if (trimmed.length === 0) return null;
  return (
    <Text variant="bodyLarge" {...rest}>
      {trimmed.map((segment, index): ReactNode => (
        <Text
          key={index}
          variant={rest.variant ?? 'bodyLarge'}
          tone={segment.href ? 'brand' : (rest.tone ?? 'primary')}
          weight={segment.bold ? '700' : rest.weight}
          style={segment.italic ? styles.italic : undefined}
          onPress={segment.href ? () => openLink(segment.href!) : undefined}
        >
          {segment.text}
        </Text>
      ))}
    </Text>
  );
});

function trimBreaks(segments: Segment[]): Segment[] {
  const copy = segments.map((segment) => ({ ...segment }));
  while (copy.length && /^\s*$/.test(copy[0].text)) copy.shift();
  while (copy.length && /^\s*$/.test(copy[copy.length - 1].text)) copy.pop();
  if (copy.length) {
    copy[0].text = copy[0].text.replace(/^\s+/, '');
    copy[copy.length - 1].text = copy[copy.length - 1].text.replace(/\s+$/, '');
  }
  return copy.map((segment) => ({ ...segment, text: segment.text.replace(/\n{3,}/g, '\n\n') }));
}

const styles = StyleSheet.create({
  italic: { fontStyle: 'italic' },
});
