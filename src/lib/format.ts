const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Compact counts like "20.6K"; Hermes lacks compact Intl notation on some platforms. */
export function formatCount(value: number | undefined): string {
  if (value === undefined) return '';
  if (value < 1000) return String(value);
  const units: [number, string][] = [
    [1_000_000_000, 'B'],
    [1_000_000, 'M'],
    [1000, 'K'],
  ];
  for (const [size, suffix] of units) {
    if (value >= size) {
      const scaled = value / size;
      const text = scaled >= 100 ? Math.round(scaled).toString() : scaled.toFixed(1).replace(/\.0$/, '');
      return `${text}${suffix}`;
    }
  }
  return String(value);
}

/** Parses ISO strings and unix-second strings. */
export function parseTime(value: string | number | undefined): number {
  if (value === undefined || value === '') return Number.NaN;
  if (typeof value === 'number') return value < 1e12 ? value * 1000 : value;
  if (/^\d+$/.test(value)) return Number(value) * 1000;
  return new Date(value).getTime();
}

export function formatDate(value: string | number | undefined): string {
  const time = parseTime(value);
  if (Number.isNaN(time)) return '';
  const date = new Date(time);
  return `${MONTHS[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;
}

export function formatRelative(value: string | number | undefined, now = Date.now()): string {
  const then = parseTime(value);
  if (Number.isNaN(then)) return '';
  const seconds = Math.max(0, Math.round((now - then) / 1000));
  if (seconds < 60) return 'just now';
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.round(hours / 24);
  if (days < 7) return `${days}d`;
  if (days < 365) return `${Math.round(days / 7)}w`;
  return `${Math.round(days / 365)}y`;
}

/** "Deviant for 4 years" from seconds since join. */
export function formatDeviantFor(seconds: number): string {
  const years = Math.floor(seconds / 31_536_000);
  if (years >= 1) return `${years} year${years === 1 ? '' : 's'}`;
  const months = Math.floor(seconds / 2_592_000);
  if (months >= 1) return `${months} month${months === 1 ? '' : 's'}`;
  const days = Math.max(1, Math.floor(seconds / 86_400));
  return `${days} day${days === 1 ? '' : 's'}`;
}
