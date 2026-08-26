import { describe, expect, it } from 'vitest';

import { parseEditorMarkup } from '../editor';

describe('parseEditorMarkup', () => {
  it('parses a document', () => {
    const document = parseEditorMarkup('{"version":"1","document":{"type":"doc","content":[{"type":"paragraph"}]}}');
    expect(document?.document.content).toHaveLength(1);
  });

  it('rejects markup that is not a document', () => {
    expect(parseEditorMarkup('<p>html</p>')).toBeUndefined();
    expect(parseEditorMarkup('{"version":"1"}')).toBeUndefined();
  });
});
