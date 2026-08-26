import { describe, expect, it } from 'vitest';

import { resolveLink } from '@/lib/link-target';

import { htmlToSegments } from '@/lib/html-segments';

describe('htmlToSegments', () => {
  it('keeps anchors as links and flattens block tags', () => {
    const segments = htmlToSegments('<p>Made for <a href="https://www.deviantart.com/tag/cyberpunk">#cyberpunk</a></p><p>by <b>me</b></p>');
    expect(segments.map((segment) => segment.text)).toEqual(['Made for ', '#cyberpunk', '\n', 'by ', 'me', '\n']);
    expect(segments[1].href).toBe('https://www.deviantart.com/tag/cyberpunk');
    expect(segments[4].bold).toBe(true);
  });

  it('turns emote images into their alt text and linkifies bare tags and mentions', () => {
    const segments = htmlToSegments('<img class="emoji" alt=":) (Smile)" src="x"> Happy Tuesday @katssby #art');
    expect(segments.map((segment) => segment.text)).toEqual([':)', ' Happy Tuesday ', '@katssby', ' ', '#art']);
    expect(segments[2].href).toBe('@katssby');
    expect(segments[4].href).toBe('#art');
  });

  it('decodes entities', () => {
    expect(htmlToSegments('Tom &amp; Jerry &#039;24')[0].text).toBe("Tom & Jerry '24");
  });
});

describe('resolveLink', () => {
  it('routes site links in-app', () => {
    expect(resolveLink('https://www.deviantart.com/tag/cyberpunk')).toEqual({ kind: 'tag', tag: 'cyberpunk' });
    expect(resolveLink('https://www.deviantart.com/katssby')).toEqual({ kind: 'user', username: 'katssby' });
    expect(resolveLink('https://katssby.deviantart.com/')).toEqual({ kind: 'user', username: 'katssby' });
    expect(resolveLink('#art')).toEqual({ kind: 'tag', tag: 'art' });
    expect(resolveLink('@someone')).toEqual({ kind: 'user', username: 'someone' });
  });

  it('sends everything else to the browser', () => {
    expect(resolveLink('https://www.deviantart.com/katssby/art/Orin-1372924888').kind).toBe('external');
    expect(resolveLink('https://example.com/x').kind).toBe('external');
  });
});
