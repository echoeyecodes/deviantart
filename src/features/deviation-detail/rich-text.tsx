import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import { Text } from '@/design/components/text';
import { space } from '@/design/tokens/spacing';
import { useOpenLink } from '@/lib/links';
import { parseEditorMarkup, type TiptapNode, type TiptapTextNode } from '@/sdk/editor';
import type { EditorText } from '@/sdk/types';

import { HtmlText } from './html-text';

export interface RichTextProps {
  /** Editor document when available; otherwise an HTML fragment. */
  content?: EditorText | null;
  html?: string | null;
  numberOfLines?: number;
}

/** Renders TipTap documents or HTML fragments as native text with links. */
export const RichText = memo(function RichText({ content, html, numberOfLines }: RichTextProps) {
  const body = content?.body;
  const document = body?.type === 'tiptap' && typeof body.markup === 'string' ? parseEditorMarkup(body.markup) : undefined;
  if (document) {
    const blocks = document.document.content.filter(hasVisibleText);
    return (
      <View style={styles.blocks}>
        {blocks.map((block, index) => (
          <Block key={index} node={block} numberOfLines={numberOfLines} />
        ))}
      </View>
    );
  }
  const markup = typeof body?.markup === 'string' && body.markup ? body.markup : typeof html === 'string' ? html : '';
  if (markup) return <HtmlText html={markup} numberOfLines={numberOfLines} />;
  const excerpt = typeof content?.excerpt === 'string' ? content.excerpt.replace(/\[(EMOTE|EMOJI|DEVIATION|IMAGE|GIF)\]/g, '').trim() : '';
  if (!excerpt) return null;
  return (
    <Text variant="bodyLarge" numberOfLines={numberOfLines}>
      {excerpt}
    </Text>
  );
});

function hasVisibleText(node: TiptapNode): boolean {
  return ['heading', 'paragraph', 'blockquote', 'bulletList', 'orderedList'].includes(node.type);
}

function Block({ node, numberOfLines }: { node: TiptapNode; numberOfLines?: number }) {
  if (node.type === 'heading') {
    return (
      <Text variant="title" numberOfLines={numberOfLines}>
        <Inline nodes={node.content} />
      </Text>
    );
  }
  if (node.type === 'bulletList' || node.type === 'orderedList') {
    return (
      <View style={styles.list}>
        {(node.content ?? []).map((item, index) => (
          <Text key={index} variant="bodyLarge">
            {node.type === 'orderedList' ? `${index + 1}. ` : '•  '}
            <Inline nodes={(item as TiptapNode).content?.flatMap((p) => (p as TiptapNode).content ?? [])} />
          </Text>
        ))}
      </View>
    );
  }
  return (
    <Text variant="bodyLarge" tone={node.type === 'blockquote' ? 'secondary' : 'primary'} numberOfLines={numberOfLines}>
      <Inline nodes={node.content} />
    </Text>
  );
}

function Inline({ nodes }: { nodes: (TiptapNode | TiptapTextNode)[] | undefined }) {
  const openLink = useOpenLink();
  if (!nodes) return null;
  return (
    <>
      {nodes.map((node, index) => {
        if (node.type === 'hardBreak') return '\n';
        if (node.type === 'text') {
          const textNode = node as TiptapTextNode;
          const link = textNode.marks?.find((mark) => mark.type === 'link')?.attrs?.href as string | undefined;
          const bold = textNode.marks?.some((mark) => mark.type === 'bold');
          const italic = textNode.marks?.some((mark) => mark.type === 'italic');
          if (!link && /[#@]/.test(textNode.text)) return <LinkifiedText key={index} text={textNode.text} bold={bold} italic={italic} />;
          return (
            <Text
              key={index}
              variant="bodyLarge"
              tone={link ? 'brand' : 'primary'}
              weight={bold ? '700' : undefined}
              style={italic ? styles.italic : undefined}
              onPress={link ? () => openLink(link) : undefined}
            >
              {textNode.text}
            </Text>
          );
        }
        if (node.type === 'da-mention') {
          const username = (node as TiptapNode).attrs?.username as string | undefined;
          return username ? (
            <Text key={index} variant="bodyLarge" tone="brand" onPress={() => openLink(`@${username}`)}>
              @{username}
            </Text>
          ) : null;
        }
        if (node.type === 'da-emote' || node.type === 'emoji' || node.type === 'da-emoji') {
          const attrs = (node as TiptapNode).attrs ?? {};
          const text = [attrs.text, attrs.emoji, attrs.alt, attrs.title, attrs.name].find(
            (value): value is string => typeof value === 'string',
          );
          return text ? <Text key={index}>{text}</Text> : null;
        }
        if (node.type === 'da-hashtag' || node.type === 'hashtag') {
          const tag = (node as TiptapNode).attrs?.tag as string | undefined;
          return tag ? (
            <Text key={index} variant="bodyLarge" tone="brand" onPress={() => openLink(`#${tag}`)}>
              #{tag}
            </Text>
          ) : null;
        }
        return <Inline key={index} nodes={(node as TiptapNode).content} />;
      })}
    </>
  );
}

const PLAIN_LINK = /(#[\p{L}\p{N}_]+|@[A-Za-z0-9-]+)/u;

function LinkifiedText({ text, bold, italic }: { text: string; bold?: boolean; italic?: boolean }) {
  const openLink = useOpenLink();
  return (
    <>
      {text.split(PLAIN_LINK).map((part, index) => {
        if (!part) return null;
        const isLink = part.match(PLAIN_LINK)?.[0] === part;
        return (
          <Text
            key={index}
            variant="bodyLarge"
            tone={isLink ? 'brand' : 'primary'}
            weight={bold ? '700' : undefined}
            style={italic ? styles.italic : undefined}
            onPress={isLink ? () => openLink(part) : undefined}
          >
            {part}
          </Text>
        );
      })}
    </>
  );
}

const styles = StyleSheet.create({
  blocks: { gap: space.md },
  list: { gap: space.xs },
  italic: { fontStyle: 'italic' },
});
