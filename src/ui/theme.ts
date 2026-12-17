import { Color } from '../engine/tiles';

export const theme = {
  felt: '#123b3a',
  feltDark: '#0b2a29',
  feltLight: '#1b504e',
  rack: '#6b4423',
  rackEdge: '#4a2e17',
  tile: '#fbf5e6',
  tileEdge: '#d9cdb0',
  gold: '#f2c14e',
  text: '#f4efe2',
  muted: '#a9c2bf',
  danger: '#ff7b6b',
  ok: '#7fd98b',
};

export const tileColor: Record<Color, string> = {
  red: '#d33a2f',
  blue: '#1f63c9',
  black: '#1f1f1f',
  yellow: '#d99a00',
};

export const colorName: Record<Color, string> = {
  red: 'Kırmızı',
  blue: 'Mavi',
  black: 'Siyah',
  yellow: 'Sarı',
};
