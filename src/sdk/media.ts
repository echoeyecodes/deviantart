import type { Deviation, DeviationImage, DeviationVideo } from './types';

/** Picks the smallest of `thumbs`, `preview`, and `content` that covers the layout width at the pixel ratio. */
export function pickImage(deviation: Deviation, targetWidth: number, scale = 1): DeviationImage | undefined {
  const needed = targetWidth * scale;
  const ladder = [...(deviation.thumbs ?? []), deviation.preview, deviation.content]
    .filter((entry): entry is DeviationImage => Boolean(entry))
    .sort((a, b) => a.width - b.width);
  return ladder.find((entry) => entry.width >= needed) ?? ladder[ladder.length - 1];
}

export function smallestImage(deviation: Deviation): DeviationImage | undefined {
  return deviation.thumbs?.[0] ?? deviation.preview;
}

export function largestImage(deviation: Deviation): DeviationImage | undefined {
  return deviation.content ?? deviation.preview ?? deviation.thumbs?.[deviation.thumbs.length - 1];
}

export function aspectRatio(deviation: Deviation): number | undefined {
  const source = deviation.preview ?? deviation.content ?? deviation.thumbs?.[deviation.thumbs.length - 1];
  return source && source.height > 0 ? source.width / source.height : undefined;
}

export function hasImage(deviation: Deviation): boolean {
  return Boolean(deviation.preview ?? deviation.content ?? deviation.thumbs?.length);
}

export function videoSources(deviation: Deviation): DeviationVideo[] {
  return [...(deviation.videos ?? [])].sort((a, b) => Number.parseInt(a.quality, 10) - Number.parseInt(b.quality, 10));
}

export function isJournalLike(deviation: Deviation): boolean {
  return !hasImage(deviation) && Boolean(deviation.text_content ?? deviation.excerpt);
}
