const RESERVED = new Set([
  'tag',
  'topic',
  'art',
  'journal',
  'status-update',
  'gallery',
  'favourites',
  'about',
  'posts',
  'shop',
  'search',
  'notifications',
  'settings',
  'users',
  'join',
  'developers',
  'core-membership',
  'daily-deviations',
  'watch',
  'about',
]);

export type LinkTarget = { kind: 'tag'; tag: string } | { kind: 'user'; username: string } | { kind: 'external'; url: string };

export function resolveLink(href: string): LinkTarget {
  const trimmed = href.trim();
  if (trimmed.startsWith('#')) return { kind: 'tag', tag: trimmed.slice(1) };
  if (trimmed.startsWith('@')) return { kind: 'user', username: trimmed.slice(1) };
  try {
    const url = new URL(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`);
    const host = url.hostname.replace(/^www\./, '');
    if (host === 'deviantart.com') {
      const parts = url.pathname.split('/').filter(Boolean);
      if (parts[0] === 'tag' && parts[1]) return { kind: 'tag', tag: decodeURIComponent(parts[1]) };
      if (parts.length === 1 && !RESERVED.has(parts[0])) return { kind: 'user', username: parts[0] };
    } else if (host.endsWith('.deviantart.com') && url.pathname === '/') {
      return { kind: 'user', username: host.split('.')[0] };
    }
    return { kind: 'external', url: url.toString() };
  } catch {
    return { kind: 'external', url: trimmed };
  }
}
