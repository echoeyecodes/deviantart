import { File, Paths } from 'expo-file-system';
import { create } from 'zustand';

const LIMIT = 8;

function storageFile(): File | undefined {
  try {
    return new File(Paths.document, 'recent-searches.json');
  } catch {
    return undefined;
  }
}

function load(): string[] {
  try {
    const file = storageFile();
    if (!file?.exists) return [];
    const parsed = JSON.parse(file.textSync()) as unknown;
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === 'string') : [];
  } catch {
    return [];
  }
}

function save(items: string[]) {
  try {
    storageFile()?.write(JSON.stringify(items));
  } catch {}
}

interface RecentSearchesState {
  items: string[];
  add(query: string): void;
  remove(query: string): void;
  clear(): void;
}

export const useRecentSearches = create<RecentSearchesState>((set) => ({
  items: load(),
  add: (query) =>
    set((state) => {
      const trimmed = query.trim();
      if (!trimmed) return state;
      const items = [trimmed, ...state.items.filter((item) => item.toLowerCase() !== trimmed.toLowerCase())].slice(0, LIMIT);
      save(items);
      return { items };
    }),
  remove: (query) =>
    set((state) => {
      const items = state.items.filter((item) => item !== query);
      save(items);
      return { items };
    }),
  clear: () => {
    save([]);
    set({ items: [] });
  },
}));
