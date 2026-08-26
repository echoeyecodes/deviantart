/** Colour scales from deviantart.com's stylesheet. Screens use `theme.ts`. */
export const palette = {
  gray1: '#ffffff',
  gray2: '#fafafa',
  gray2_1: '#f2f2f2',
  gray3: '#dcdde0',
  gray4: '#c9cacf',
  gray4_1: '#b6b7be',
  gray5: '#838592',
  gray6: '#5d5d6c',
  gray6_1: '#434651',
  gray6_2: '#363a42',
  gray6_3: '#262c31',
  gray6_4: '#2f3438',
  gray7: '#21272b',
  gray7_1: '#1e2226',
  gray8: '#161a1f',
  gray9: '#06070d',
  black: '#000000',

  green1: '#e8fff7',
  green2: '#b9ffe8',
  green3: '#9affde',
  green4: '#00e59b',
  green5: '#00c787',
  green6: '#009f6c',
  green7: '#006646',
  green8: '#004c34',
  green9: '#002e1f',

  blue4: '#a6a8ff',
  blue5: '#7579ff',
  blue6: '#5050c0',

  purple5: '#da77fd',
  purple6: '#cd4bfb',
  purple7: '#ae42d7',

  red3: '#fdd7da',
  red5: '#f53948',
  red8: '#4d040a',

  orange6: '#ff815f',
  orange8: '#df5112',

  lightblue: '#75deff',
  gold3: '#cdab5a',

  coreGeneric: '#df5112',
  coreAccess: '#ffb35c',
  corePlus: '#ff815f',
  corePro: '#e776ff',
  coreProPlus: '#ff94b4',
  coreMax: '#7579ff',
} as const;

export const gradients = {
  /** Brand CTA colour. */
  brand: ['#00f2ff', '#00ff8a'] as const,
  core: ['#ff7f63', '#ffb35c'] as const,
  purple: ['#7174f3', '#853fb0'] as const,
  dreamup: ['#01e59b', '#159fd7', '#333eff'] as const,
} as const;
