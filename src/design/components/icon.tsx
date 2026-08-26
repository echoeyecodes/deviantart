import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';

import { useTheme } from '../theme-context';
import { Logo } from './logo';
import type { TextTone } from './text';

type IoniconName = ComponentProps<typeof Ionicons>['name'];
type MaterialName = ComponentProps<typeof MaterialCommunityIcons>['name'];

/** Product icon names mapped onto Ionicons and Material glyphs. */
const icons = {
  home: { set: 'ion', name: 'home-outline' },
  homeActive: { set: 'ion', name: 'home' },
  search: { set: 'ion', name: 'search-outline' },
  searchActive: { set: 'ion', name: 'search' },
  bell: { set: 'ion', name: 'notifications-outline' },
  bellActive: { set: 'ion', name: 'notifications' },
  mail: { set: 'ion', name: 'mail-outline' },
  person: { set: 'ion', name: 'person-outline' },
  personActive: { set: 'ion', name: 'person' },
  menu: { set: 'ion', name: 'menu-outline' },
  plus: { set: 'ion', name: 'add' },
  back: { set: 'ion', name: 'chevron-back' },
  forward: { set: 'ion', name: 'chevron-forward' },
  down: { set: 'ion', name: 'chevron-down' },
  close: { set: 'ion', name: 'close' },
  more: { set: 'ion', name: 'ellipsis-horizontal' },
  fave: { set: 'ion', name: 'star-outline' },
  faveActive: { set: 'ion', name: 'star' },
  comment: { set: 'ion', name: 'chatbubble-outline' },
  share: { set: 'ion', name: 'arrow-redo-outline' },
  download: { set: 'ion', name: 'download-outline' },
  zoom: { set: 'ion', name: 'scan-outline' },
  eye: { set: 'ion', name: 'eye-outline' },
  gift: { set: 'ion', name: 'gift-outline' },
  collect: { set: 'ion', name: 'bookmark-outline' },
  collectActive: { set: 'ion', name: 'bookmark' },
  people: { set: 'ion', name: 'people-outline' },
  spark: { set: 'ion', name: 'flash' },
  sparkle: { set: 'ion', name: 'sparkles-outline' },
  link: { set: 'ion', name: 'link-outline' },
  location: { set: 'ion', name: 'location-outline' },
  cake: { set: 'ion', name: 'gift-outline' },
  crown: { set: 'material', name: 'crown' },
  logo: { set: 'material', name: 'alpha-d-box' },
  ai: { set: 'material', name: 'unicorn-variant' },
  play: { set: 'ion', name: 'play' },
  lock: { set: 'ion', name: 'lock-closed-outline' },
  check: { set: 'ion', name: 'checkmark' },
  filter: { set: 'ion', name: 'options-outline' },
  logout: { set: 'ion', name: 'log-out-outline' },
} as const satisfies Record<string, { set: 'ion'; name: IoniconName } | { set: 'material'; name: MaterialName }>;

export type IconName = keyof typeof icons;

export interface IconProps {
  name: IconName;
  size?: number;
  tone?: TextTone;
  color?: string;
}

export function Icon({ name, size = 22, tone = 'primary', color }: IconProps) {
  const { colors } = useTheme();
  const resolved =
    color ??
    (tone === 'brand' ? colors.brand : tone === 'inverse' ? colors.text.inverse : tone === 'error' ? colors.error : colors.text[tone]);
  if (name === 'logo') return <Logo size={size} color={tone === 'brand' && !color ? 'brand' : resolved} />;
  const glyph = icons[name];
  if (glyph.set === 'material') return <MaterialCommunityIcons name={glyph.name} size={size} color={resolved} />;
  return <Ionicons name={glyph.name} size={size} color={resolved} />;
}
