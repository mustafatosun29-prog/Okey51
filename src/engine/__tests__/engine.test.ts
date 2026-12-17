import { describe, expect, it } from 'vitest';
import { Color, Tile, createDeck, okeyFromIndicator, seededRng } from '../tiles';
import { addToMeld, bestArrangement, bestPairs, meldValue, validatePair, validateRun, validateSet } from '../melds';
import {
  GameState,
  discard,
  drawFromStack,
  newGame,
  openNeed,
  openPairs,
  openSeries,
  scoreHand,
  takeDiscard,
} from '../game';
import { botTurn } from '../bot';

let nextId = 1000;
const T = (color: Color, num: number): Tile => ({ id: nextId++, color, num, fake: false });
const FAKE = (): Tile => ({ id: nextId++, color: 'black', num: 0, fake: true });
const OKEY = { color: 'red' as Color, num: 5 }; // kırmızı 5 okey

describe('taşlar', () => {
  it('106 taş var', () => {
    const d = createDeck();
    expect(d.length).toBe(106);
    expect(d.filter((t) => t.fake).length).toBe(2);
  });
  it('göstergenin bir fazlası okey, 13 ise 1', () => {
    expect(okeyFromIndicator(T('blue', 7))).toEqual({ color: 'blue', num: 8 });
    expect(okeyFromIndicator(T('blue', 13))).toEqual({ color: 'blue', num: 1 });
  });
});

describe('perler', () => {
  it('seri ve değeri', () => {
    const s = validateRun([T('blue', 3), T('blue', 4), T('blue', 5)], OKEY)!;
    expect(meldValue('run', s)).toBe(12);
  });
  it('12-13-1 geçerli, 13-1-2 geçersiz', () => {
    expect(validateRun([T('blue', 12), T('blue', 13), T('blue', 1)], OKEY)).not.toBeNull();
    expect(validateRun([T('blue', 13), T('blue', 1), T('blue', 2)], OKEY)).toBeNull();
  });
  it('okey boşluk doldurur', () => {
    const s = validateRun([T('blue', 3), T('red', 5), T('blue', 5)], OKEY)!;
    expect(s.map((x) => x.num)).toEqual([3, 4, 5]);
  });
  it('sahte okey okeyin yerine geçer', () => {
    expect(validateRun([T('red', 3), T('red', 4), FAKE()], OKEY)).not.toBeNull();
  });
  it('grup: aynı sayı farklı renk', () => {
    expect(validateSet([T('blue', 9), T('black', 9), T('yellow', 9)], OKEY)).not.toBeNull();
    expect(validateSet([T('blue', 9), T('blue', 9), T('yellow', 9)], OKEY)).toBeNull();
  });
  it('çift: 5-5 + 8-8 = 13', () => {
    const a = validatePair([T('blue', 5), T('blue', 5)], OKEY)!;
    const b = validatePair([T('black', 8), T('black', 8)], OKEY)!;
    expect(meldValue('pair', a) + meldValue('pair', b)).toBe(13);
    expect(validatePair([T('blue', 5), T('red', 5)], OKEY)).not.toBeNull(); // red 5 okey
    expect(validatePair([T('blue', 5), T('black', 5)], OKEY)).toBeNull();
  });
  it('işleme', () => {
    const slots = validateRun([T('blue', 3), T('blue', 4), T('blue', 5)], OKEY)!;
    const m = { id: 1, owner: 0, kind: 'run' as const, slots };
    expect(addToMeld(m, T('blue', 6), OKEY)).not.toBeNull();
    expect(addToMeld(m, T('blue', 2), OKEY)).not.toBeNull();
    expect(addToMeld(m, T('blue', 8), OKEY)).toBeNull();
    const pair = { id: 2, owner: 0, kind: 'pair' as const, slots: validatePair([T('blue', 5), T('blue', 5)], OKEY)! };
    expect(addToMeld(pair, T('blue', 5), OKEY)).toBeNull();
  });
  it('en iyi dizilim', () => {
    const hand = [
      T('blue', 10), T('blue', 11), T('blue', 12), T('blue', 13),
      T('black', 9), T('yellow', 9), T('red', 9),
      T('yellow', 1), T('black', 2),
    ];
    const a = bestArrangement(hand, OKEY);
    expect(a.value).toBe(46 + 27);
  });
  it('12-13-1 en iyi dizilimde bulunur', () => {
    const a = bestArrangement([T('blue', 1), T('blue', 12), T('blue', 13)], OKEY);
    expect(a.used).toBe(3);
  });
  it('en iyi çiftler okeyle eşleşir', () => {
    const p = bestPairs([T('blue', 9), T('blue', 9), T('black', 13), T('red', 5)], OKEY);
    expect(p.value).toBe(22);
  });
});

function fixedGame(hands: Tile[][], okeyInd: Tile): GameState {
  const s = newGame(['Sen', 'B1', 'B2', 'B3'], 3, seededRng(1));
  s.indicator = okeyInd;
  s.okey = okeyFromIndicator(okeyInd);
  s.players.forEach((p, i) => (p.hand = hands[i]));
  s.current = 0;
  s.phase = 'play';
  return s;
}

describe('oyun kuralları', () => {
  it('dağıtım: başlayan 15, diğerleri 14', () => {
    const s = newGame(['a', 'b', 'c', 'd'], 1, seededRng(42));
    const counts = s.players.map((p) => p.hand.length).sort();
    expect(counts).toEqual([14, 14, 14, 15]);
    expect(s.stack.length).toBe(106 - 57 - 1);
  });

  it('51 altı açılmaz, katlamalı açış öncekini geçmeli', () => {
    const run1 = [T('blue', 11), T('blue', 12), T('blue', 13)]; // 36
    const run2 = [T('black', 3), T('black', 4), T('black', 5), T('black', 6)]; // 18 → 54
    const extra = T('yellow', 2);
    let s = fixedGame([[...run1, ...run2, extra], [], [], []], T('red', 7));
    expect(() => openSeries(s, [run1.map((t) => t.id)])).toThrow(/51/);
    s = openSeries(s, [run1.map((t) => t.id), run2.map((t) => t.id)]);
    expect(s.players[0].opened).toBe('series');
    expect(openNeed(s, 'series')).toBe(55);
  });

  it('çiftle açış 26 ister ve katlanır', () => {
    const pairs = [
      [T('blue', 13), T('blue', 13)],
      [T('black', 13), T('black', 13)],
    ];
    const extra = T('yellow', 2);
    let s = fixedGame([[...pairs.flat(), extra], [], [], []], T('red', 7));
    s = openPairs(s, pairs.map((p) => p.map((t) => t.id)));
    expect(s.players[0].openValue).toBe(26);
    expect(openNeed(s, 'pairs')).toBe(27);
  });

  it('yerden alan açmadan atamaz', () => {
    let s = fixedGame([[T('blue', 1), T('blue', 9)], [], [], [T('red', 3)]], T('red', 7));
    s.players[3].discards = [T('yellow', 4)];
    s.phase = 'draw';
    s = takeDiscard(s);
    expect(() => discard(s, s.players[0].hand[0].id)).toThrow(/Yerden/);
  });

  it('puanlama: biten -100, açamayan 200, okey 100, çiftle biterse 2 kat', () => {
    const okeyInd = T('red', 4); // okey kırmızı 5
    const s = fixedGame([[], [T('blue', 3), T('red', 5)], [T('blue', 9)], []], okeyInd);
    s.players[1].opened = 'series';
    s.players[3].opened = 'series';
    s.players[0].opened = 'series';
    let r = scoreHand(s, 0, false);
    expect(r.scores).toEqual([-100, 103, 200, 0]);
    s.players[0].opened = 'pairs';
    r = scoreHand(s, 0, true);
    expect(r.scores).toEqual([-200, 206, 400, 0]);
  });

  it('botlar birçok eli hatasız oynar ve taş kaybolmaz', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const rng = seededRng(seed);
      let s = newGame(['a', 'b', 'c', 'd'], 1, rng, -1);
      let turns = 0;
      while (s.phase === 'draw' || s.phase === 'play') {
        s = botTurn(s);
        turns++;
        const count =
          s.stack.length +
          s.players.reduce((n, p) => n + p.hand.length + p.discards.length, 0) +
          s.table.reduce((n, m) => n + m.slots.length, 0) +
          1;
        expect(count).toBe(106);
        expect(turns).toBeLessThan(500);
      }
      expect(s.result).not.toBeNull();
    }
  });
});
