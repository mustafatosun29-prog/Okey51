// Per (seri/grup), çift doğrulama, işleme ve en iyi el arama.
import { Color, COLORS, HIGH_ACE_VALUE, OkeyInfo, Tile, effective, isWild } from './tiles';

export type MeldKind = 'run' | 'set' | 'pair';

/** Perdeki bir yuva: hangi taş, hangi rengi ve sayıyı temsil ediyor. num 14 = 13'ten sonraki 1. */
export interface Slot {
  tileId: number;
  color: Color;
  num: number;
}

export interface Meld {
  id: number;
  owner: number;
  kind: MeldKind;
  slots: Slot[];
}

export function slotValue(num: number): number {
  return num === 14 ? HIGH_ACE_VALUE : num;
}

export function meldValue(kind: MeldKind, slots: Slot[]): number {
  if (kind === 'pair') return slotValue(slots[0].num);
  return slots.reduce((sum, s) => sum + slotValue(s.num), 0);
}

function split(tiles: Tile[], okey: OkeyInfo) {
  const wilds = tiles.filter((t) => isWild(t, okey));
  const normals = tiles.filter((t) => !isWild(t, okey)).map((t) => ({ t, ...effective(t, okey) }));
  return { wilds, normals };
}

/** Seri (aynı renk, ardışık) doğrula. Geçerliyse yuvaları döndürür. */
export function validateRun(tiles: Tile[], okey: OkeyInfo): Slot[] | null {
  if (tiles.length < 3 || tiles.length > 13) return null;
  const { wilds, normals } = split(tiles, okey);
  if (normals.length === 0) return null;
  const color = normals[0].color;
  if (normals.some((n) => n.color !== color)) return null;
  for (const aceHigh of [false, true]) {
    const placed = normals
      .map((n) => ({ tileId: n.t.id, color, num: aceHigh && n.num === 1 ? 14 : n.num }))
      .sort((a, b) => a.num - b.num);
    const nums = placed.map((p) => p.num);
    if (new Set(nums).size !== nums.length) continue;
    let start = nums[0];
    let end = nums[nums.length - 1];
    const gaps = end - start + 1 - nums.length;
    if (gaps > wilds.length) continue;
    let extra = wilds.length - gaps;
    let endExt = 0;
    let startExt = 0;
    while (extra > 0 && end + endExt < 14 && !(start === 1 && end + endExt + 1 === 14)) {
      endExt++;
      extra--;
    }
    while (extra > 0 && start - startExt > 1) {
      startExt++;
      extra--;
    }
    if (extra > 0) continue;
    start -= startExt;
    end += endExt;
    if (start === 1 && end === 14) continue;
    const slots: Slot[] = [];
    let w = 0;
    for (let n = start; n <= end; n++) {
      const p = placed.find((x) => x.num === n);
      if (p) slots.push(p);
      else slots.push({ tileId: wilds[w++].id, color, num: n });
    }
    return slots;
  }
  return null;
}

/** Grup (aynı sayı, farklı renk, 3-4 taş) doğrula. */
export function validateSet(tiles: Tile[], okey: OkeyInfo): Slot[] | null {
  if (tiles.length < 3 || tiles.length > 4) return null;
  const { wilds, normals } = split(tiles, okey);
  if (normals.length === 0) return null;
  const num = normals[0].num;
  if (normals.some((n) => n.num !== num)) return null;
  const used = new Set(normals.map((n) => n.color));
  if (used.size !== normals.length) return null;
  const free = COLORS.filter((c) => !used.has(c));
  const slots: Slot[] = normals.map((n) => ({ tileId: n.t.id, color: n.color, num }));
  wilds.forEach((w, i) => slots.push({ tileId: w.id, color: free[i], num }));
  return slots;
}

export function validateMeld(tiles: Tile[], okey: OkeyInfo): { kind: 'run' | 'set'; slots: Slot[] } | null {
  const run = validateRun(tiles, okey);
  if (run) return { kind: 'run', slots: run };
  const set = validateSet(tiles, okey);
  if (set) return { kind: 'set', slots: set };
  return null;
}

/** Çift: aynı renk ve sayıda iki taş; okey her taşla çift olur. */
export function validatePair(tiles: Tile[], okey: OkeyInfo): Slot[] | null {
  if (tiles.length !== 2) return null;
  const { wilds, normals } = split(tiles, okey);
  if (normals.length === 2) {
    if (normals[0].color !== normals[1].color || normals[0].num !== normals[1].num) return null;
    return normals.map((n) => ({ tileId: n.t.id, color: n.color, num: n.num }));
  }
  const base = normals[0] ?? { color: okey.color, num: okey.num };
  const slots: Slot[] = normals.map((n) => ({ tileId: n.t.id, color: n.color, num: n.num }));
  wilds.forEach((w) => slots.push({ tileId: w.id, color: base.color, num: base.num }));
  return slots;
}

/** Masadaki pere taş işle. Olursa yeni yuvaları döndürür. */
export function addToMeld(meld: Meld, tile: Tile, okey: OkeyInfo): Slot[] | null {
  if (meld.kind === 'pair') return null;
  const wild = isWild(tile, okey);
  const eff = effective(tile, okey);
  if (meld.kind === 'set') {
    if (meld.slots.length >= 4) return null;
    const used = new Set(meld.slots.map((s) => s.color));
    const num = meld.slots[0].num;
    if (wild) {
      const c = COLORS.find((x) => !used.has(x))!;
      return [...meld.slots, { tileId: tile.id, color: c, num }];
    }
    if (eff.num !== num || used.has(eff.color)) return null;
    return [...meld.slots, { tileId: tile.id, color: eff.color, num }];
  }
  const color = meld.slots[0].color;
  const start = meld.slots[0].num;
  const end = meld.slots[meld.slots.length - 1].num;
  const canHigh = end < 14 && !(start === 1 && end + 1 === 14);
  const canLow = start > 1 && !(end === 14 && start - 1 === 1);
  if (meld.slots.length >= 13) return null;
  if (wild) {
    if (canHigh) return [...meld.slots, { tileId: tile.id, color, num: end + 1 }];
    if (canLow) return [{ tileId: tile.id, color, num: start - 1 }, ...meld.slots];
    return null;
  }
  if (eff.color !== color) return null;
  const pos = eff.num === 1 && end === 13 ? 14 : eff.num;
  if (canHigh && pos === end + 1) return [...meld.slots, { tileId: tile.id, color, num: pos }];
  if (canLow && pos === start - 1) return [{ tileId: tile.id, color, num: pos }, ...meld.slots];
  return null;
}

// ---------------------------------------------------------------------------
// En iyi seri/grup bölüşümü (botlar ve "açmak için kalan" göstergesi için)

export interface Arrangement {
  groups: Tile[][];
  value: number;
  used: number;
}

interface Norm {
  t: Tile;
  color: Color;
  num: number;
}

/**
 * Eldeki taşlardan ayrık per kümesi bul.
 * objective 'value': toplam değeri en büyük; 'tiles': en çok taşı kullanan.
 */
export function bestArrangement(hand: Tile[], okey: OkeyInfo, objective: 'value' | 'tiles' = 'value'): Arrangement {
  const wildsAll = hand.filter((t) => isWild(t, okey));
  const normals: Norm[] = hand
    .filter((t) => !isWild(t, okey))
    .map((t) => ({ t, ...effective(t, okey) }))
    .sort((a, b) => a.num - b.num || a.color.localeCompare(b.color) || a.t.id - b.t.id);

  let best: Arrangement = { groups: [], value: 0, used: 0 };
  const score = (a: Arrangement) => (objective === 'value' ? a.value * 100 + a.used : a.used * 1000 + a.value);
  let budget = 200000; // arama sınırı

  const dfs = (rest: Norm[], wilds: Tile[], groups: Tile[][], value: number, used: number) => {
    if (--budget < 0) return;
    const cur = { groups, value, used };
    if (score(cur) > score(best)) best = { groups: groups.slice(), value, used };
    if (rest.length === 0) return;
    const [t, ...others] = rest;

    const take = (positions: { color: Color; num: number }[], slotNums: number[]) => {
      // positions: t hariç gerekli taşlar
      const pool = others.slice();
      const chosen: Tile[] = [t.t];
      let w = 0;
      for (const p of positions) {
        const idx = pool.findIndex((n) => n.color === p.color && n.num === p.num);
        if (idx >= 0) {
          chosen.push(pool[idx].t);
          pool.splice(idx, 1);
        } else {
          if (w >= wilds.length) return;
          chosen.push(wilds[w++]);
        }
      }
      const v = slotNums.reduce((s, n) => s + slotValue(n), 0);
      groups.push(chosen);
      dfs(pool, wilds.slice(w), groups, value + v, used + chosen.length);
      groups.pop();
    };

    // Seriler: t en küçük kullanılan normal taş; altındaki yuvalar yalnızca okeyle dolar.
    const posList = t.num === 1 ? [1, 14] : [t.num];
    for (const pos of posList) {
      const aceHigh = pos === 14;
      const sFrom = aceHigh ? 2 : Math.max(1, pos - wilds.length);
      const sTo = aceHigh ? 12 : pos;
      for (let s = sFrom; s <= sTo; s++) {
        for (let e = Math.max(s + 2, pos); e <= 14 && e - s < 13; e++) {
          if (s === 1 && e === 14) continue;
          const positions: { color: Color; num: number }[] = [];
          const slotNums: number[] = [];
          for (let n = s; n <= e; n++) {
            slotNums.push(n);
            if (n === pos) continue;
            // t'den küçük normal taşlar zaten işlendi; o yuvalar ve 14 yalnızca okeyle dolar
            if ((!aceHigh && n < pos) || n === 14) positions.push({ color: t.color, num: -1 });
            else positions.push({ color: t.color, num: n });
          }
          take(positions, slotNums);
        }
      }
    }
    // Gruplar
    const otherColors = COLORS.filter((c) => c !== t.color);
    const subsets: Color[][] = [
      [otherColors[0], otherColors[1]],
      [otherColors[0], otherColors[2]],
      [otherColors[1], otherColors[2]],
      otherColors,
    ];
    for (const sub of subsets) {
      take(
        sub.map((c) => ({ color: c, num: t.num })),
        [t.num, ...sub.map(() => t.num)],
      );
    }
    // t kullanılmaz
    dfs(others, wilds, groups, value, used);
  };

  dfs(normals, wildsAll, [], 0, 0);
  return best;
}

/** En iyi çiftler: değer sırasıyla. Okeyler en yüksek teklerle eşleşir. */
export function bestPairs(hand: Tile[], okey: OkeyInfo): Arrangement {
  const wilds = hand.filter((t) => isWild(t, okey));
  const byKey = new Map<string, Tile[]>();
  for (const t of hand) {
    if (isWild(t, okey)) continue;
    const e = effective(t, okey);
    const k = `${e.color}-${e.num}`;
    byKey.set(k, [...(byKey.get(k) ?? []), t]);
  }
  const groups: Tile[][] = [];
  let value = 0;
  const singles: Tile[] = [];
  for (const list of byKey.values()) {
    if (list.length >= 2) {
      groups.push([list[0], list[1]]);
      value += effective(list[0], okey).num;
    } else singles.push(list[0]);
  }
  singles.sort((a, b) => effective(b, okey).num - effective(a, okey).num);
  let w = 0;
  for (const s of singles) {
    if (w >= wilds.length) break;
    groups.push([s, wilds[w++]]);
    value += effective(s, okey).num;
  }
  if (wilds.length - w >= 2) {
    groups.push([wilds[w], wilds[w + 1]]);
    value += okey.num;
  }
  groups.sort((a, b) => effective(b[0], okey).num - effective(a[0], okey).num);
  return { groups, value, used: groups.length * 2 };
}
