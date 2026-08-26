import { createContext, useContext, useMemo, type PropsWithChildren } from 'react';
import { useColorScheme } from 'react-native';

import { darkTheme, lightTheme, type Theme } from './tokens/theme';

const ThemeContext = createContext<Theme>(darkTheme);

export interface ThemeProviderProps extends PropsWithChildren {
  /** The viewer's preference wins; the device scheme is the fallback. */
  scheme?: 'dark' | 'light';
}

export function ThemeProvider({ scheme, children }: ThemeProviderProps) {
  const deviceScheme = useColorScheme();
  const resolved = scheme ?? (deviceScheme === 'light' ? 'light' : 'dark');
  const theme = useMemo(() => (resolved === 'light' ? lightTheme : darkTheme), [resolved]);
  return <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>;
}

export function useTheme(): Theme {
  return useContext(ThemeContext);
}
