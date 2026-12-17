// Basit ama makul bir bot: açabildiği an açar, işleyebildiğini işler, en işe yaramaz taşı atar.
import { addToMeld, bestArrangement, bestPairs } from './melds';
import {
  GameState,
  addTile,
  discard,
  drawFromStack,
  layDown,
  leftOf,
  openNeed,
  openPairs,
  openSeries,
  returnDiscard,
  takeDiscard,
} from './game';
import { Tile, effective, isWild } from './tiles';

function attempt(s: GameState, fn: (s: GameState) => GameState): GameState | null {
  try {
    return fn(s);
  } catch {
    return null;
  }
}

/** Açabiliyorsa açılmış durumu döndürür. */
export function tryOpen(s: GameState): GameState | null {
  const p = s.players[s.current];
  if (p.opened) return null;
  const hand = p.hand;
  const taken = s.takenDiscard?.id;

  const pairs = bestPairs(hand, s.okey);
  const series = bestArrangement(hand, s.okey, 'value');

  const trySeries = () => {
    let groups = series.groups.slice();
    if (taken !== undefined && !groups.flat().some((t) => t.id === taken)) return null;
    if (groups.flat().length >= hand.length) {
      // atacak taş kalsın: en düşük değerli peri bırak
      groups = groups.slice().sort((a, b) => a.length - b.length).slice(1);
    }
    return attempt(s, (x) => openSeries(x, groups.map((g) => g.map((t) => t.id))));
  };
  const tryPairs = () => {
    let groups = pairs.groups.slice();
    if (groups.length * 2 >= hand.length) groups = groups.slice(0, groups.length - 1);
    if (taken !== undefined && !groups.flat().some((t) => t.id === taken)) return null;
    return attempt(s, (x) => openPairs(x, groups.map((g) => g.map((t) => t.id))));
  };

  const preferPairs = pairs.groups.length >= 5 && series.value < openNeed(s, 'series');
  if (preferPairs) return tryPairs() ?? trySeries();
  if (series.value >= openNeed(s, 'series')) return trySeries() ?? tryPairs();
  if (pairs.value >= openNeed(s, 'pairs')) return tryPairs();
  return null;
}

/** Açmış oyuncu: indirebileceği her şeyi indirir, işleyebileceği her şeyi işler. */
export function layEverything(s0: GameState): GameState {
  let s = s0;
  const i = s.current;
  for (let guard = 0; guard < 30; guard++) {
    const p = s.players[i];
    let changed = false;
    if (p.opened === 'series') {
      const arr = bestArrangement(p.hand, s.okey, 'tiles');
      for (const g of arr.groups) {
        const next = attempt(s, (x) => layDown(x, g.map((t) => t.id)));
        if (next) {
          s = next;
          changed = true;
        }
      }
    } else if (p.opened === 'pairs') {
      for (const g of bestPairs(p.hand, s.okey).groups) {
        const next = attempt(s, (x) => layDown(x, g.map((t) => t.id)));
        if (next) {
          s = next;
          changed = true;
        }
      }
    }
    for (const t of s.players[i].hand.slice()) {
      if (isWild(t, s.okey)) continue; // okeyi sakla: okeyle bitirmek -200
      for (const m of s.table) {
        if (!addToMeld(m, t, s.okey)) continue;
        const next = attempt(s, (x) => addTile(x, t.id, m.id));
        if (next) {
          s = next;
          changed = true;
          break;
        }
      }
    }
    if (!changed) break;
  }
  return s;
}

/** Atılacak taşı seç: en az işe yarayan, eşitlikte cezası en yüksek olan. */
export function chooseDiscard(s: GameState): Tile {
  const p = s.players[s.current];
  const hand = p.hand;
  if (hand.length === 1) return hand[0];
  const normals = hand.filter((t) => !isWild(t, s.okey));
  if (normals.length === 0) return hand[0];
  const inMeld = new Set(bestArrangement(hand, s.okey, 'tiles').groups.flat().map((t) => t.id));
  const score = (t: Tile) => {
    const e = effective(t, s.okey);
    let u = inMeld.has(t.id) ? 100 : 0;
    if (p.opened && s.table.some((m) => addToMeld(m, t, s.okey))) u += 80;
    for (const o of hand) {
      if (o.id === t.id || isWild(o, s.okey)) continue;
      const f = effective(o, s.okey);
      if (f.color === e.color && f.num === e.num) u += p.opened === 'series' ? 2 : 12;
      else if (f.color === e.color && Math.abs(f.num - e.num) === 1) u += 10;
      else if (f.color === e.color && Math.abs(f.num - e.num) === 2) u += 5;
      else if (f.num === e.num && f.color !== e.color) u += 8;
    }
    return u * 100 - e.num;
  };
  return normals.slice().sort((a, b) => score(a) - score(b))[0];
}

/** Botun tüm turunu oyna. */
export function botTurn(s0: GameState): GameState {
  let s = s0;
  const i = s.current;
  if (s.phase === 'draw') {
    const p = s.players[i];
    const top = s.players[leftOf(i)].discards.at(-1);
    if (top) {
      if (!p.opened) {
        const taken = attempt(s, takeDiscard);
        if (taken) {
          const opened = tryOpen(taken);
          s = opened ?? s;
        }
      } else {
        const useful =
          s.table.some((m) => !isWild(top, s.okey) && addToMeld(m, top, s.okey)) ||
          bestArrangement([...p.hand, top], s.okey, 'tiles').groups.flat().some((t) => t.id === top.id);
        if (useful) s = attempt(s, takeDiscard) ?? s;
      }
    }
    if (s.phase === 'draw') s = drawFromStack(s);
    if (s.phase !== 'play') return s; // deste bitti
  }
  if (s.takenDiscard && !s.players[i].opened) s = returnDiscard(s); // güvenlik
  if (s.phase === 'draw') s = drawFromStack(s);
  if (s.phase !== 'play') return s;
  if (!s.players[i].opened) s = tryOpen(s) ?? s;
  if (s.players[i].opened) s = layEverything(s);
  return discard(s, chooseDiscard(s).id);
}
