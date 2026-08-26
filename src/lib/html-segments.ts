const ENTITIES: Record<string, string> = {
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#039;': "'",
  '&#39;': "'",
  '&nbsp;': ' ',
};

function decode(text: string): string {
  return text
    .replace(/&(?:amp|lt|gt|quot|#0?39|nbsp);/g, (entity) => ENTITIES[entity] ?? entity)
    .replace(/&#(\d+);/g, (_, code: string) => String.fromCodePoint(Number(code)));
}

export interface Segment {
  text: string;
  href?: string;
  bold?: boolean;
  italic?: boolean;
}

const TOKEN = /<\/?([a-zA-Z][a-zA-Z0-9]*)([^>]*)>/g;

/** Converts API HTML fragments into styled text segments; anchors become links, emotes become alt text, unknown tags are dropped. */
export function htmlToSegments(html: string): Segment[] {
  const segments: Segment[] = [];
  const state = { href: undefined as string | undefined, bold: 0, italic: 0 };
  let last = 0;
  const push = (raw: string) => {
    const text = decode(raw);
    if (!text) return;
    segments.push({ text, href: state.href, bold: state.bold > 0, italic: state.italic > 0 });
  };
  for (const match of html.matchAll(TOKEN)) {
    push(html.slice(last, match.index));
    last = (match.index ?? 0) + match[0].length;
    const closing = match[0].startsWith('</');
    const tag = match[1].toLowerCase();
    const attrs = match[2] ?? '';
    switch (tag) {
      case 'a':
        state.href = closing ? undefined : (/href="([^"]*)"/.exec(attrs)?.[1] ?? undefined);
        break;
      case 'b':
      case 'strong':
        state.bold += closing ? -1 : 1;
        break;
      case 'i':
      case 'em':
        state.italic += closing ? -1 : 1;
        break;
      case 'br':
        push('\n');
        break;
      case 'p':
      case 'div':
      case 'li':
        if (closing) push('\n');
        break;
      case 'img': {
        const alt = /alt="([^"]*)"/.exec(attrs)?.[1] ?? /title="([^"]*)"/.exec(attrs)?.[1];
        if (alt) push(alt.includes('(') ? alt.slice(0, alt.indexOf('(')).trim() || alt : alt);
        break;
      }
    }
  }
  push(html.slice(last));
  return linkifyPlain(segments);
}

const PLAIN_LINK = /(#[\p{L}\p{N}_]+|@[A-Za-z0-9-]+|https?:\/\/[^\s<]+)/u;

/** Links bare `#tags`, `@mentions`, and URLs. */
function linkifyPlain(segments: Segment[]): Segment[] {
  const out: Segment[] = [];
  for (const segment of segments) {
    if (segment.href) {
      out.push(segment);
      continue;
    }
    const parts = segment.text.split(PLAIN_LINK);
    for (const part of parts) {
      if (!part) continue;
      out.push(
        PLAIN_LINK.test(part) && part.match(PLAIN_LINK)?.[0] === part ? { ...segment, text: part, href: part } : { ...segment, text: part },
      );
    }
  }
  return out.filter((segment) => segment.text.length > 0);
}
