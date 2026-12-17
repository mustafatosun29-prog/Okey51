// Oyun durumu ve kurallar. Tüm eylemler yeni bir durum döndürür; geçersiz eylem Türkçe hata fırlatır.
import { Meld, addToMeld, meldValue, validateMeld, validatePair } from './melds';
import {
  OkeyInfo,
  Rng,
  Tile,
  createDeck,
  isWild,
  okeyFromIndicator,
  penaltyValue,
  shuffle,
} from './tiles';

export const PLAYER_COUNT = 4;
export const SERIES_MIN = 51;
export const PAIRS_MIN = 26;
export const FINISH_SCORE = -100;
export const OKEY_FINISH_SCORE = -200;
export const NEVER_OPENED_PENALTY = 200;
export const OKEY_IN_HAND_PENALTY = 100;

export type OpenKind = 'series' | 'pairs';

export interface Player {
  name: string;
  isBot: boolean;
  hand: Tile[];
  opened: OpenKind | null;
  openValue: number;
  discards: Tile[];
}

export interface HandResult {
  finisher: number | null; // null: deste bitti, kimse bitiremedi
  okeyFinish: boolean;
  pairsFinish: boolean;
  scores: number[];
  reasons: string[];
}

export interface GameState {
  players: Player[];
  stack: Tile[];
  indicator: Tile;
  okey: OkeyInfo;
  table: Meld[];
  current: number;
  dealer: number;
  phase: 'draw' | 'play' | 'handOver' | 'gameOver';
  takenDiscard: Tile | null; // bu tur yerden alınan taş
  openedThisTurn: boolean;
  lastSeriesOpen: number; // katlama için son seri açış değeri
  lastPairsOpen: number; // katlama için son çift açış değeri
  handNo: number; // 1'den başlar
  totalHands: number;
  history: number[][]; // her elin puanları
  result: HandResult | null;
  nextMeldId: number;
  log: string[];
}

/** Oyuncunun solundaki (ondan önce oynayan) oyuncu. */
export function leftOf(i: number): number {
  return (i + PLAYER_COUNT - 1) % PLAYER_COUNT;
}

export function totals(s: GameState): number[] {
  return s.players.map((_, i) => s.history.reduce((sum, h) => sum + h[i], 0));
}

/** Açmak için gereken en az değer (katlamalı). */
export function openNeed(s: GameState, kind: OpenKind): number {
  return kind === 'series' ? Math.max(SERIES_MIN, s.lastSeriesOpen + 1) : Math.max(PAIRS_MIN, s.lastPairsOpen + 1);
}

function clone(s: GameState): GameState {
  return JSON.parse(JSON.stringify(s));
}

function fail(msg: string): never {
  throw new Error(msg);
}

export function newGame(names: string[], totalHands: number, rng: Rng, humanIndex = 0): GameState {
  const base: GameState = {
    players: names.map((name, i) => ({ name, isBot: i !== humanIndex, hand: [], opened: null, openValue: 0, discards: [] })),
    stack: [],
    indicator: { id: -1, color: 'red', num: 1, fake: false },
    okey: { color: 'red', num: 2 },
    table: [],
    current: 0,
    dealer: Math.floor(rng() * PLAYER_COUNT),
    phase: 'draw',
    takenDiscard: null,
    openedThisTurn: false,
    lastSeriesOpen: 0,
    lastPairsOpen: 0,
    handNo: 0,
    totalHands,
    history: [],
    result: null,
    nextMeldId: 1,
    log: [],
  };
  return dealHand(base, rng, false);
}

/** Yeni el dağıt. rotate: dağıtıcıyı bir sonraki oyuncuya geçir. */
export function dealHand(prev: GameState, rng: Rng, rotate = true): GameState {
  const s = clone(prev);
  if (rotate) s.dealer = (s.dealer + 1) % PLAYER_COUNT;
  let deck = shuffle(createDeck(), rng);
  const indIdx = deck.findIndex((t) => !t.fake);
  s.indicator = deck.splice(indIdx, 1)[0];
  s.okey = okeyFromIndicator(s.indicator);
  for (const p of s.players) {
    p.hand = [];
    p.opened = null;
    p.openValue = 0;
    p.discards = [];
  }
  for (let k = 0; k < PLAYER_COUNT; k++) {
    const i = (s.dealer + k) % PLAYER_COUNT;
    const n = k === 0 ? 15 : 14;
    s.players[i].hand = deck.splice(0, n);
  }
  s.stack = deck;
  s.table = [];
  s.current = s.dealer;
  s.phase = 'play'; // dağıtıcı 15 taşla başlar, çekmeden atar
  s.takenDiscard = null;
  s.openedThisTurn = false;
  s.lastSeriesOpen = 0;
  s.lastPairsOpen = 0;
  s.handNo += 1;
  s.result = null;
  s.log = [`${s.handNo}. el başladı. ${s.players[s.dealer].name} başlıyor.`];
  return s;
}

function me(s: GameState) {
  return s.players[s.current];
}

function takeFromHand(p: Player, ids: number[]): Tile[] {
  const tiles = ids.map((id) => p.hand.find((t) => t.id === id) ?? fail('Bu taş elinde değil.'));
  if (new Set(ids).size !== ids.length) fail('Aynı taş iki kez seçildi.');
  return tiles;
}

function removeFromHand(p: Player, ids: number[]) {
  p.hand = p.hand.filter((t) => !ids.includes(t.id));
}

export function drawFromStack(prev: GameState): GameState {
  if (prev.phase !== 'draw') fail('Şu an taş çekemezsin.');
  const s = clone(prev);
  if (s.stack.length === 0) return endHand(s, null, false);
  const t = s.stack.pop()!;
  me(s).hand.push(t);
  s.phase = 'play';
  return s;
}

/** Soldaki oyuncunun attığı taşı al. Açmamış oyuncu bu taşla aynı tur açmak zorundadır. */
export function takeDiscard(prev: GameState): GameState {
  if (prev.phase !== 'draw') fail('Şu an taş alamazsın.');
  const s = clone(prev);
  const left = s.players[leftOf(s.current)];
  const t = left.discards.pop() ?? fail('Yerde alınacak taş yok.');
  me(s).hand.push(t);
  s.takenDiscard = t;
  s.phase = 'play';
  return s;
}

/** Yerden alınan taşı geri koy (açamayacaksan). */
export function returnDiscard(prev: GameState): GameState {
  if (!prev.takenDiscard || prev.openedThisTurn || prev.phase !== 'play') fail('Geri koyulacak taş yok.');
  const s = clone(prev);
  const t = s.takenDiscard!;
  removeFromHand(me(s), [t.id]);
  s.players[leftOf(s.current)].discards.push(t);
  s.takenDiscard = null;
  s.phase = 'draw';
  return s;
}

function mustBePlaying(s: GameState) {
  if (s.phase !== 'play') fail('Önce taş çekmelisin.');
}

function leavesDiscard(p: Player, used: number) {
  if (p.hand.length - used < 1) fail('Atmak için elinde en az bir taş kalmalı.');
}

/** Seri/grup ile el aç. */
export function openSeries(prev: GameState, groups: number[][]): GameState {
  mustBePlaying(prev);
  const s = clone(prev);
  const p = me(s);
  if (p.opened) fail('Zaten açtın.');
  if (groups.length === 0) fail('Per seçmedin.');
  const all = groups.flat();
  takeFromHand(p, all);
  leavesDiscard(p, all.length);
  if (s.takenDiscard && !all.includes(s.takenDiscard.id)) fail('Yerden aldığın taşı açarken kullanmalısın.');
  const melds: Meld[] = groups.map((ids) => {
    const v = validateMeld(takeFromHand(p, ids), s.okey) ?? fail('Geçersiz per var.');
    return { id: s.nextMeldId++, owner: s.current, kind: v.kind, slots: v.slots };
  });
  const value = melds.reduce((sum, m) => sum + meldValue(m.kind, m.slots), 0);
  const need = openNeed(s, 'series');
  if (value < need) fail(`Açmak için ${need} gerekiyor, seçtiklerin ${value}.`);
  s.table.push(...melds);
  removeFromHand(p, all);
  p.opened = 'series';
  p.openValue = value;
  s.lastSeriesOpen = value;
  s.openedThisTurn = true;
  s.log.push(`${p.name} ${value} ile seri açtı.`);
  return s;
}

/** Çiftlerle el aç. Her çift tek taş değeri sayılır. */
export function openPairs(prev: GameState, pairs: number[][]): GameState {
  mustBePlaying(prev);
  const s = clone(prev);
  const p = me(s);
  if (p.opened) fail('Zaten açtın.');
  if (pairs.length === 0) fail('Çift seçmedin.');
  const all = pairs.flat();
  takeFromHand(p, all);
  leavesDiscard(p, all.length);
  if (s.takenDiscard && !all.includes(s.takenDiscard.id)) fail('Yerden aldığın taşı açarken kullanmalısın.');
  const melds: Meld[] = pairs.map((ids) => {
    const slots = validatePair(takeFromHand(p, ids), s.okey) ?? fail('Geçersiz çift var.');
    return { id: s.nextMeldId++, owner: s.current, kind: 'pair', slots };
  });
  const value = melds.reduce((sum, m) => sum + meldValue(m.kind, m.slots), 0);
  const need = openNeed(s, 'pairs');
  if (value < need) fail(`Çiftle açmak için ${need} gerekiyor, seçtiklerin ${value}.`);
  s.table.push(...melds);
  removeFromHand(p, all);
  p.opened = 'pairs';
  p.openValue = value;
  s.lastPairsOpen = value;
  s.openedThisTurn = true;
  s.log.push(`${p.name} ${value} ile çift açtı.`);
  return s;
}

/** Açmış oyuncu yeni per indirir (seriyle açan seri/grup, çiftle açan çift). */
export function layDown(prev: GameState, ids: number[]): GameState {
  mustBePlaying(prev);
  const s = clone(prev);
  const p = me(s);
  if (!p.opened) fail('Önce el açmalısın.');
  const tiles = takeFromHand(p, ids);
  leavesDiscard(p, ids.length);
  if (p.opened === 'series') {
    const v = validateMeld(tiles, s.okey) ?? fail('Geçersiz per.');
    s.table.push({ id: s.nextMeldId++, owner: s.current, kind: v.kind, slots: v.slots });
  } else {
    const slots = validatePair(tiles, s.okey) ?? fail('Geçersiz çift.');
    s.table.push({ id: s.nextMeldId++, owner: s.current, kind: 'pair', slots });
  }
  removeFromHand(p, ids);
  return s;
}

/** Masadaki bir pere taş işle. Çiftle açan da işleyebilir. */
export function addTile(prev: GameState, tileId: number, meldId: number): GameState {
  mustBePlaying(prev);
  const s = clone(prev);
  const p = me(s);
  if (!p.opened) fail('İşlemek için önce el açmalısın.');
  const [tile] = takeFromHand(p, [tileId]);
  leavesDiscard(p, 1);
  const meld = s.table.find((m) => m.id === meldId) ?? fail('Per bulunamadı.');
  const slots = addToMeld(meld, tile, s.okey) ?? fail('Bu taş bu pere işlenmez.');
  meld.slots = slots;
  removeFromHand(p, [tileId]);
  return s;
}

export function discard(prev: GameState, tileId: number): GameState {
  mustBePlaying(prev);
  const s = clone(prev);
  const p = me(s);
  if (s.takenDiscard && !p.opened) fail('Yerden aldığın taşla açmalısın ya da taşı geri koymalısın.');
  const [tile] = takeFromHand(p, [tileId]);
  removeFromHand(p, [tileId]);
  p.discards.push(tile);
  if (p.hand.length === 0) {
    return endHand(s, s.current, isWild(tile, s.okey));
  }
  s.current = (s.current + 1) % PLAYER_COUNT;
  s.phase = 'draw';
  s.takenDiscard = null;
  s.openedThisTurn = false;
  return s;
}

/** Elin puanlarını hesapla (düşük puan iyidir). */
export function scoreHand(s: GameState, finisher: number | null, okeyFinish: boolean): HandResult {
  const pairsFinish = finisher !== null && s.players[finisher].opened === 'pairs';
  const mult = pairsFinish ? 2 : 1;
  const scores: number[] = [];
  const reasons: string[] = [];
  s.players.forEach((p, i) => {
    if (i === finisher) {
      scores.push(okeyFinish ? OKEY_FINISH_SCORE : FINISH_SCORE);
      reasons.push(okeyFinish ? 'Okeyle bitirdi' : 'Bitirdi');
      return;
    }
    if (!p.opened) {
      scores.push(NEVER_OPENED_PENALTY * mult);
      reasons.push(mult > 1 ? 'Açamadı (çift bitti, 2 kat)' : 'Açamadı');
      return;
    }
    let sum = 0;
    let okeys = 0;
    for (const t of p.hand) {
      if (isWild(t, s.okey)) okeys++;
      else sum += penaltyValue(t, s.okey);
    }
    const total = (sum + okeys * OKEY_IN_HAND_PENALTY) * mult;
    scores.push(total);
    const parts = [`Elde ${sum}`];
    if (okeys) parts.push(`${okeys} okey (+${okeys * OKEY_IN_HAND_PENALTY})`);
    if (mult > 1) parts.push('2 kat');
    reasons.push(parts.join(', '));
  });
  return { finisher, okeyFinish, pairsFinish, scores, reasons };
}

function endHand(s: GameState, finisher: number | null, okeyFinish: boolean): GameState {
  const result = scoreHand(s, finisher, okeyFinish);
  s.result = result;
  s.history.push(result.scores);
  s.phase = s.handNo >= s.totalHands ? 'gameOver' : 'handOver';
  s.log.push(finisher === null ? 'Deste bitti, el berabere sonuçlandı.' : `${s.players[finisher].name} eli bitirdi!`);
  return s;
}
