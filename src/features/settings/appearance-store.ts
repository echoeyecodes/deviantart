import { File, Paths } from 'expo-file-system';
import { create } from 'zustand';

export type Appearance = 'system' | 'dark' | 'light';

function storage(): File | undefined {
  try {
    return new File(Paths.document, 'appearance.json');
  } catch {
    return undefined;
  }
}

function load(): Appearance {
  try {
    const file = storage();
    const value = file?.exists ? (JSON.parse(file.textSync()) as { appearance?: Appearance }).appearance : undefined;
    return value === 'dark' || value === 'light' ? value : 'system';
  } catch {
    return 'system';
  }
}

interface AppearanceState {
  appearance: Appearance;
  setAppearance(next: Appearance): void;
}

/** Colour scheme preference: dark, light, or system. */
export const useAppearance = create<AppearanceState>((set) => ({
  appearance: load(),
  setAppearance: (next) => {
    set({ appearance: next });
    try {
      storage()?.write(JSON.stringify({ appearance: next }));
    } catch {}
  },
}));
