import { palette } from './palette';

export interface ThemeColors {
  brand: string;
  brandHover: string;
  onBrand: string;
  bg: { primary: string; secondary: string; tertiary: string; elevated: string };
  text: { primary: string; secondary: string; tertiary: string; inverse: string };
  divider: { strong: string; default: string; subtle: string };
  stroke: { subtle: string; default: string; strong: string };
  error: string;
  warning: string;
  success: string;
  /** Scrim behind sheets and over mature content. */
  overlay: string;
  placeholder: [string, string];
  core: { generic: string; plus: string; pro: string; proPlus: string; max: string };
}

export interface Theme {
  scheme: 'dark' | 'light';
  colors: ThemeColors;
}

const core = {
  generic: palette.coreGeneric,
  plus: palette.corePlus,
  pro: palette.corePro,
  proPlus: palette.coreProPlus,
  max: palette.coreMax,
};

export const darkTheme: Theme = {
  scheme: 'dark',
  colors: {
    brand: palette.green4,
    brandHover: palette.green5,
    onBrand: palette.gray9,
    bg: { primary: palette.gray9, secondary: palette.gray8, tertiary: palette.gray7, elevated: palette.gray7_1 },
    text: { primary: palette.gray2_1, secondary: palette.gray4, tertiary: palette.gray5, inverse: palette.gray9 },
    divider: { strong: palette.gray6_1, default: palette.gray7, subtle: palette.gray6_2 },
    stroke: { subtle: palette.gray7, default: palette.gray6_2, strong: palette.gray6_1 },
    error: palette.red5,
    warning: '#ffb35c',
    success: palette.green4,
    overlay: 'rgba(6, 7, 13, 0.72)',
    placeholder: [palette.gray6, palette.gray7],
    core,
  },
};

export const lightTheme: Theme = {
  scheme: 'light',
  colors: {
    brand: palette.green5,
    brandHover: palette.green6,
    onBrand: palette.gray9,
    bg: { primary: palette.gray2_1, secondary: palette.gray2, tertiary: palette.gray1, elevated: palette.gray1 },
    text: { primary: palette.gray9, secondary: palette.gray6, tertiary: palette.gray5, inverse: palette.gray1 },
    divider: { strong: palette.gray3, default: palette.gray3, subtle: palette.gray3 },
    stroke: { subtle: palette.gray3, default: palette.gray4, strong: palette.gray4_1 },
    error: palette.red5,
    warning: '#e87e05',
    success: palette.green5,
    overlay: 'rgba(6, 7, 13, 0.55)',
    placeholder: [palette.gray3, palette.gray4],
    core,
  },
};
