// Taşlar, deste, gösterge ve okey belirleme.

export type Color = 'red' | 'blue' | 'black' | 'yellow';
export const COLORS: Color[] = ['red', 'blue', 'black', 'yellow'];

export interface Tile {
  id: number;
  color: Color;
  num: number; // 1..13 (sahte okey için 0)
  fake: boolean; // sahte okey
}

/** Okey'in rengi ve sayısı. */
export interface OkeyInfo {
  color: Color;
  num: number;
}

/** 13'ten sonra gelen 1'in değeri (12-13-1 serisinde). Varsayım: 14. */
export const HIGH_ACE_VALUE = 14;

export type Rng = () => number;

/** Tekrarlanabilir rastgele sayı üretici (testler ve tohumlu oyunlar için). */
export function seededRng(seed: number): Rng {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5;
    s >>>= 0;
    return s / 4294967296;
  };
}

export function createDeck(): Tile[] {
  const tiles: Tile[] = [];
  let id = 0;
  for (let copy = 0; copy < 2; copy++) {
    for (const color of COLORS) {
      for (let num = 1; num <= 13; num++) {
        tiles.push({ id: id++, color, num, fake: false });
      }
    }
  }
  tiles.push({ id: id++, color: 'black', num: 0, fake: true });
  tiles.push({ id: id++, color: 'black', num: 0, fake: true });
  return tiles; // 106 taş
}

export function shuffle<T>(arr: T[], rng: Rng): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Göstergenin bir fazlası okeydir; 13'ün okeyi 1'dir. */
export function okeyFromIndicator(indicator: Tile): OkeyInfo {
  return { color: indicator.color, num: indicator.num === 13 ? 1 : indicator.num + 1 };
}

/** Gerçek okey (joker) mi? */
export function isWild(t: Tile, okey: OkeyInfo): boolean {
  return !t.fake && t.color === okey.color && t.num === okey.num;
}

/** Taşın oyundaki kimliği: sahte okey, okeyin yerine geçer. */
export function effective(t: Tile, okey: OkeyInfo): { color: Color; num: number } {
  if (t.fake) return { color: okey.color, num: okey.num };
  return { color: t.color, num: t.num };
}

/** Elde kalan taşın ceza değeri (okey hariç). */
export function penaltyValue(t: Tile, okey: OkeyInfo): number {
  return effective(t, okey).num;
}

export const COLOR_ORDER: Record<Color, number> = { red: 0, blue: 1, black: 2, yellow: 3 };

/** createDeck sırasıyla id'den taşı geri üret (masadaki perleri çizmek için). */
export function tileFromId(id: number): Tile {
  if (id >= 104) return { id, color: 'black', num: 0, fake: true };
  const k = id % 52;
  return { id, color: COLORS[Math.floor(k / 13)], num: (k % 13) + 1, fake: false };
}
