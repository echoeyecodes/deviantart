import { describe, expect, it } from 'vitest';

import { formatCount, formatDate, formatDeviantFor, formatRelative } from '../format';

describe('formatCount', () => {
  it('matches the site', () => {
    expect(formatCount(199)).toBe('199');
    expect(formatCount(20_600)).toBe('20.6K');
    expect(formatCount(178_600)).toBe('179K');
    expect(formatCount(4_400)).toBe('4.4K');
    expect(formatCount(1_000_000)).toBe('1M');
  });
});

describe('dates', () => {
  it('formats absolute dates', () => {
    expect(formatDate('2022-08-25T10:00:00-0700')).toBe('Aug 25, 2022');
  });

  it('formats relative time', () => {
    const now = Date.parse('2026-08-26T12:00:00Z');
    expect(formatRelative('2026-08-26T11:59:30Z', now)).toBe('just now');
    expect(formatRelative('2026-08-26T09:00:00Z', now)).toBe('3h');
    expect(formatRelative('2026-08-20T09:00:00Z', now)).toBe('6d');
  });

  it('formats the deviant-for counter', () => {
    expect(formatDeviantFor(4 * 31_536_000 + 5)).toBe('4 years');
    expect(formatDeviantFor(2_907_719)).toBe('1 month');
  });
});
