/** TipTap document shape used by `text_content` bodies. */
export interface TiptapTextNode {
  type: 'text';
  text: string;
  marks?: { type: string; attrs?: Record<string, unknown> }[];
}

export interface TiptapNode {
  type: string;
  attrs?: Record<string, unknown>;
  content?: (TiptapNode | TiptapTextNode)[];
}

export interface TiptapDocument {
  version: string;
  document: { type: 'doc'; content: TiptapNode[] };
  features?: unknown[];
}

export function parseEditorMarkup(markup: string): TiptapDocument | undefined {
  try {
    const parsed = JSON.parse(markup) as TiptapDocument;
    return parsed?.document?.type === 'doc' ? parsed : undefined;
  } catch {
    return undefined;
  }
}
