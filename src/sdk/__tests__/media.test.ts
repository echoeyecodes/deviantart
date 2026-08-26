import { describe, expect, it } from 'vitest';

import { aspectRatio, hasImage, isJournalLike, largestImage, pickImage, videoSources } from '../media';
import type { Deviation } from '../types';

const image = (width: number, height: number) => ({ src: `https://cdn/${width}.jpg`, width, height, transparency: false });

const deviation = {
  deviationid: '1',
  printid: null,
  is_deleted: false,
  thumbs: [image(150, 84), image(300, 168), image(414, 232)],
  preview: image(1024, 574),
  content: { ...image(1920, 1076), filesize: 100 },
  videos: [
    { src: 'v720', quality: '720p', filesize: 2, duration: 10 },
    { src: 'v360', quality: '360p', filesize: 1, duration: 10 },
  ],
} as unknown as Deviation;

describe('pickImage', () => {
  it('chooses the smallest rendition covering width × scale', () => {
    expect(pickImage(deviation, 200, 1)?.width).toBe(300);
    expect(pickImage(deviation, 390, 2)?.width).toBe(1024);
    expect(pickImage(deviation, 390, 3)?.width).toBe(1920);
  });

  it('falls back to the largest rendition when nothing covers the target', () => {
    expect(pickImage(deviation, 4000, 1)?.width).toBe(1920);
  });

  it('handles deviations without images', () => {
    const text = { deviationid: '2', printid: null, is_deleted: false, excerpt: 'hi' } as unknown as Deviation;
    expect(pickImage(text, 100)).toBeUndefined();
    expect(hasImage(text)).toBe(false);
    expect(isJournalLike(text)).toBe(true);
  });
});

describe('helpers', () => {
  it('prefers content, then preview, for the largest image', () => {
    expect(largestImage(deviation)?.width).toBe(1920);
  });

  it('derives the aspect ratio from the preview', () => {
    expect(aspectRatio(deviation)).toBeCloseTo(1024 / 574);
  });

  it('sorts video qualities ascending', () => {
    expect(videoSources(deviation).map((video) => video.quality)).toEqual(['360p', '720p']);
  });
});
