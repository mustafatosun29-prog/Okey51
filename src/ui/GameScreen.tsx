import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { botTurn } from '../engine/bot';
import {
  GameState,
  addTile,
  dealHand,
  discard,
  drawFromStack,
  layDown,
  leftOf,
  newGame,
  openNeed,
  openPairs,
  openSeries,
  returnDiscard,
  takeDiscard,
  totals,
} from '../engine/game';
import { Meld, bestArrangement, bestPairs, meldValue, validateMeld, validatePair } from '../engine/melds';
import { COLOR_ORDER, Rng, Tile, effective, isWild, seededRng, tileFromId } from '../engine/tiles';
import { ScoreBoard } from './ScoreBoard';
import { Avatar, Chip, Felt, MiniRack, Wood } from './Decor';
import { RulesModal } from './RulesView';
import { StackView, TileView } from './TileView';
import { theme, tileColor } from './theme';

const ME = 0;
const NAMES = ['Sen', 'Ayşe', 'Kemal', 'Zeynep'];
const BOT_DELAY = 750;

interface Staged {
  kind: 'meld' | 'pair';
  ids: number[];
  value: number;
}

export function GameScreen({ hands, onExit }: { hands: number; onExit: () => void }) {
  const rng = useRef<Rng>(seededRng(Date.now() % 2147483647)).current;
  const [game, setGame] = useState<GameState>(() => newGame(NAMES, hands, rng, ME));
  const [order, setOrder] = useState<number[]>([]);
  const [selected, setSelected] = useState<number[]>([]);
  const [staged, setStaged] = useState<Staged[]>([]);
  const [toast, setToast] = useState<string | null>(null);
  const [showScores, setShowScores] = useState(false);
  const [showRules, setShowRules] = useState(false);
  const { width } = useWindowDimensions();

  const me = game.players[ME];
  const myTurn = game.current === ME && (game.phase === 'draw' || game.phase === 'play');
  const handOver = game.phase === 'handOver' || game.phase === 'gameOver';
  const tileById = useMemo(() => new Map(me.hand.map((t) => [t.id, t])), [me.hand]);

  // Istaka sırası: elden çıkanı sil, yeni geleni sona ekle
  useEffect(() => {
    setOrder((prev) => {
      const ids = new Set(me.hand.map((t) => t.id));
      const kept = prev.filter((id) => ids.has(id));
      const added = me.hand.filter((t) => !kept.includes(t.id)).map((t) => t.id);
      return [...kept, ...added];
    });
    setSelected((sel) => sel.filter((id) => me.hand.some((t) => t.id === id)));
    setStaged((st) => st.filter((g) => g.ids.every((id) => me.hand.some((t) => t.id === id))));
  }, [me.hand]);

  // Botlar
  useEffect(() => {
    if (handOver) {
      setShowScores(true);
      return;
    }
    if (!game.players[game.current].isBot) return;
    const timer = setTimeout(() => setGame((g) => botTurn(g)), BOT_DELAY);
    return () => clearTimeout(timer);
  }, [game, handOver]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2800);
    return () => clearTimeout(t);
  }, [toast]);

  const act = (fn: (g: GameState) => GameState) => {
    try {
      setGame(fn(game));
      setSelected([]);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  // Boyutlar
  const rackTile = Math.max(28, Math.min(48, (width - 32) / 16.5));
  const tableTile = Math.max(20, Math.min(30, rackTile * 0.62));

  // Açma göstergesi
  const needSeries = openNeed(game, 'series');
  const needPairs = openNeed(game, 'pairs');
  const bestS = useMemo(() => bestArrangement(me.hand, game.okey, 'value'), [me.hand, game.okey]);
  const bestP = useMemo(() => bestPairs(me.hand, game.okey), [me.hand, game.okey]);
  const stagedSeries = staged.filter((g) => g.kind === 'meld').reduce((s, g) => s + g.value, 0);
  const stagedPairs = staged.filter((g) => g.kind === 'pair').reduce((s, g) => s + g.value, 0);
  const stagedIds = new Set(staged.flatMap((g) => g.ids));

  const toggle = (id: number) => setSelected((sel) => (sel.includes(id) ? sel.filter((x) => x !== id) : [...sel, id]));

  const stage = () => {
    const tiles = selected.map((id) => tileById.get(id)!).filter(Boolean);
    if (tiles.length === 2) {
      const slots = validatePair(tiles, game.okey);
      if (!slots) return setToast('Bu iki taş çift olmaz.');
      setStaged((s) => [...s, { kind: 'pair', ids: selected, value: meldValue('pair', slots) }]);
    } else {
      const v = validateMeld(tiles, game.okey);
      if (!v) return setToast('Seçtiğin taşlar seri ya da grup olmuyor.');
      setStaged((s) => [...s, { kind: 'meld', ids: selected, value: meldValue(v.kind, v.slots) }]);
    }
    setSelected([]);
  };

  const suggest = () => {
    const sRatio = bestS.value / needSeries;
    const pRatio = bestP.value / needPairs;
    if (sRatio >= pRatio && bestS.groups.length) {
      setStaged(bestS.groups.map((g) => ({ kind: 'meld', ids: g.map((t) => t.id), value: validateMeldValue(g) })));
    } else if (bestP.groups.length) {
      setStaged(bestP.groups.map((g) => ({ kind: 'pair', ids: g.map((t) => t.id), value: effective(g[0], game.okey).num })));
    } else setToast('Elinde per bulunamadı.');
    setSelected([]);
  };
  const validateMeldValue = (g: Tile[]) => {
    const v = validateMeld(g, game.okey);
    return v ? meldValue(v.kind, v.slots) : 0;
  };

  const doOpen = (kind: 'series' | 'pairs') =>
    act((g) => {
      const groups = staged.filter((s) => s.kind === (kind === 'series' ? 'meld' : 'pair')).map((s) => s.ids);
      const next = kind === 'series' ? openSeries(g, groups) : openPairs(g, groups);
      setStaged([]);
      return next;
    });

  const sortBy = (mode: 'series' | 'pairs') => {
    const tiles = order.map((id) => tileById.get(id)!).filter(Boolean);
    const key = (t: Tile) => {
      if (isWild(t, game.okey)) return 1e6;
      const e = effective(t, game.okey);
      return mode === 'series' ? COLOR_ORDER[e.color] * 100 + e.num : e.num * 10 + COLOR_ORDER[e.color];
    };
    setOrder(tiles.sort((a, b) => key(a) - key(b)).map((t) => t.id));
  };

  const move = (dir: -1 | 1) => {
    if (selected.length !== 1) return setToast('Taşımak için bir taş seç.');
    const id = selected[0];
    setOrder((o) => {
      const i = o.indexOf(id);
      const j = i + dir;
      if (j < 0 || j >= o.length) return o;
      const n = o.slice();
      [n[i], n[j]] = [n[j], n[i]];
      return n;
    });
  };

  const onMeldPress = (m: Meld) => {
    if (!myTurn || game.phase !== 'play') return;
    if (selected.length !== 1) return setToast('İşlemek için elinden bir taş seç, sonra pere dokun.');
    act((g) => addTile(g, selected[0], m.id));
  };

  const leftIdx = leftOf(ME);
  const leftTop = game.players[leftIdx].discards.at(-1);
  const myTop = me.discards.at(-1);

  const nextHand = () => {
    setShowScores(false);
    setStaged([]);
    setSelected([]);
    setGame((g) => dealHand(g, rng));
  };
  const newGameFn = () => {
    setShowScores(false);
    onExit();
  };

  const status = (() => {
    if (handOver) return 'El bitti';
    if (!myTurn) return `${game.players[game.current].name} oynuyor…`;
    if (game.phase === 'draw') return 'Sıra sende: desteden çek ya da soldan yerden al';
    if (game.takenDiscard && !me.opened) return 'Yerden aldığın taşla açmalısın (ya da geri koy)';
    return 'Taş at, açabiliyorsan aç ya da işle';
  })();

  return (
    <View style={styles.root}>
      <Felt />
      {/* Üst çubuk */}
      <View style={styles.topBar}>
        <Text style={styles.topText}>
          El {game.handNo}/{game.totalHands}
        </Text>
        <Text style={[styles.topText, styles.status]} numberOfLines={1}>
          {toast ?? status}
        </Text>
        <SmallBtn label="Kurallar" onPress={() => setShowRules(true)} />
        <SmallBtn label="Puanlar" onPress={() => setShowScores(true)} />
        <SmallBtn label="Menü" onPress={onExit} />
      </View>

      <View style={styles.middle}>
        {/* Sol rakip: onun attığını alabilirsin */}
        <View style={styles.side}>
          <Opponent state={game} idx={leftIdx} />
          <Text style={styles.caption}>Yerden al</Text>
          {leftTop ? (
            <TileView
              tile={leftTop}
              okey={game.okey}
              size={Math.min(rackTile * 0.75, 34)}
              onPress={myTurn && game.phase === 'draw' ? () => act(takeDiscard) : undefined}
            />
          ) : (
            <EmptySlot size={Math.min(rackTile * 0.75, 34)} />
          )}
        </View>

        {/* Orta: üst rakip, masa */}
        <View style={styles.center}>
          <Opponent state={game} idx={2} horizontal />
          <ScrollView style={styles.table} contentContainerStyle={styles.tableContent}>
            {game.table.length === 0 && <Text style={styles.empty}>Henüz kimse açmadı</Text>}
            {game.table.map((m) => (
              <Pressable key={m.id} onPress={() => onMeldPress(m)} style={styles.meld}>
                <Text style={styles.meldOwner}>{game.players[m.owner].name[0]}</Text>
                {m.slots.map((s) => (
                  <TileView
                    key={s.tileId}
                    tile={tileFromId(s.tileId)}
                    okey={game.okey}
                    size={tableTile}
                    showAs={{ color: s.color, num: s.num }}
                  />
                ))}
              </Pressable>
            ))}
          </ScrollView>
        </View>

        {/* Sağ rakip ve senin attığın */}
        <View style={styles.side}>
          <Opponent state={game} idx={1} />
          <Text style={styles.caption}>Attığın</Text>
          {myTop ? <TileView tile={myTop} okey={game.okey} size={Math.min(rackTile * 0.75, 34)} /> : <EmptySlot size={Math.min(rackTile * 0.75, 34)} />}
        </View>
      </View>

      {/* Bilgi ve eylemler */}
      <View style={styles.infoRow}>
        <Pressable onPress={myTurn && game.phase === 'draw' ? () => act(drawFromStack) : undefined}>
          <StackView size={rackTile * 0.8} count={game.stack.length} />
        </Pressable>
        <View style={styles.indicator}>
          <TileView tile={game.indicator} okey={game.okey} size={rackTile * 0.7} />
          <Text style={styles.caption}>
            okey{' '}
            <Text style={[styles.okeyChip, { color: tileColor[game.okey.color] }]}> {game.okey.num} </Text>
          </Text>
        </View>
        <View style={styles.meter}>
          {me.opened ? (
            <Text style={styles.meterText}>
              {me.opened === 'series' ? 'Seriyle' : 'Çiftle'} açtın ({me.openValue}). Per indir, işle ya da at.
            </Text>
          ) : (
            <>
              <Meter label="Seri" have={Math.max(bestS.value, stagedSeries)} need={needSeries} staged={stagedSeries} />
              <Meter label="Çift" have={Math.max(bestP.value, stagedPairs)} need={needPairs} staged={stagedPairs} />
            </>
          )}
        </View>
        <View style={styles.actions}>
          {myTurn && game.phase === 'draw' && (
            <>
              <ActBtn label="Desteden çek" onPress={() => act(drawFromStack)} primary />
              {leftTop && <ActBtn label="Yerden al" onPress={() => act(takeDiscard)} />}
            </>
          )}
          {myTurn && game.phase === 'play' && (
            <>
              {!me.opened && (
                <>
                  <ActBtn label="Öner" onPress={suggest} />
                  {selected.length >= 2 && <ActBtn label="Per yap" onPress={stage} />}
                  {stagedSeries > 0 && <ActBtn label={`Seriyle aç (${stagedSeries})`} onPress={() => doOpen('series')} primary />}
                  {stagedPairs > 0 && <ActBtn label={`Çiftle aç (${stagedPairs})`} onPress={() => doOpen('pairs')} primary />}
                  {staged.length > 0 && <ActBtn label="Boz" onPress={() => setStaged([])} />}
                  {game.takenDiscard && <ActBtn label="Geri koy" onPress={() => act(returnDiscard)} />}
                </>
              )}
              {me.opened && selected.length >= 2 && <ActBtn label="İndir" onPress={() => act((g) => layDown(g, selected))} />}
              {selected.length === 1 && !stagedIds.has(selected[0]) && (
                <ActBtn label="At" onPress={() => act((g) => discard(g, selected[0]))} primary />
              )}
            </>
          )}
        </View>
      </View>

      {/* Istaka */}
      <View style={styles.rack}>
        <Wood />
        {staged.length > 0 && (
          <View style={styles.stagedRow}>
            {staged.map((g, k) => (
              <View key={k} style={styles.stagedGroup}>
                {g.ids.map((id) => tileById.get(id) && (
                  <TileView key={id} tile={tileById.get(id)!} okey={game.okey} size={rackTile * 0.6} />
                ))}
                <Text style={styles.stagedVal}>{g.value}</Text>
              </View>
            ))}
          </View>
        )}
        <View style={styles.handRow}>
          {order
            .filter((id) => tileById.has(id))
            .map((id) => (
              <TileView
                key={id}
                tile={tileById.get(id)!}
                okey={game.okey}
                size={rackTile}
                selected={selected.includes(id)}
                dim={stagedIds.has(id)}
                onPress={() => toggle(id)}
                testID="hand-tile"
              />
            ))}
        </View>
        <View style={styles.rackTools}>
          <SmallBtn label="Seri diz" onPress={() => sortBy('series')} />
          <SmallBtn label="Çift diz" onPress={() => sortBy('pairs')} />
          <SmallBtn label="◀" onPress={() => move(-1)} />
          <SmallBtn label="▶" onPress={() => move(1)} />
          <Text style={styles.caption}>Puan: {totals(game)[ME]}</Text>
        </View>
      </View>

      <RulesModal visible={showRules} onClose={() => setShowRules(false)} />
      <ScoreBoard
        state={game}
        visible={showScores}
        onClose={handOver ? undefined : () => setShowScores(false)}
        onNext={game.phase === 'handOver' ? nextHand : undefined}
        onNewGame={game.phase === 'gameOver' ? newGameFn : undefined}
      />
    </View>
  );
}

function Opponent({ state, idx, horizontal }: { state: GameState; idx: number; horizontal?: boolean }) {
  const p = state.players[idx];
  const active = state.current === idx && (state.phase === 'draw' || state.phase === 'play');
  const top = p.discards.at(-1);
  return (
    <View style={[styles.opp, horizontal && styles.oppH, active && styles.oppActive]}>
      <Avatar idx={idx} size={horizontal ? 30 : 26} active={active} />
      <View style={{ alignItems: horizontal ? 'flex-start' : 'center', gap: 3 }}>
        <Text style={styles.oppName}>{p.name}</Text>
        <Chip text={p.opened ? `${p.opened === 'series' ? 'Seri' : 'Çift'} ${p.openValue}` : `${p.hand.length} taş`} tone={p.opened ? 'ok' : 'muted'} />
      </View>
      <MiniRack count={p.hand.length} size={horizontal ? 9 : 7} />
      {idx === 2 && top && <TileView tile={top} okey={state.okey} size={20} />}
    </View>
  );
}

function Meter({ label, have, need, staged }: { label: string; have: number; need: number; staged: number }) {
  const left = Math.max(0, need - have);
  const pct = Math.min(1, have / need);
  return (
    <View style={styles.meterBox}>
      <Text style={styles.meterText}>
        {label}: {have}/{need} {left === 0 ? '✓ açabilirsin' : `· ${left} kaldı`}
        {staged > 0 ? ` · hazır ${staged}` : ''}
      </Text>
      <View style={styles.bar}>
        <View style={[styles.barFill, { width: `${pct * 100}%`, backgroundColor: left === 0 ? theme.ok : theme.gold }]} />
      </View>
    </View>
  );
}

function EmptySlot({ size }: { size: number }) {
  return <View style={{ width: size, height: size * 1.38, borderRadius: 6, borderWidth: 1, borderColor: '#3c6b68', borderStyle: 'dashed' }} />;
}

function SmallBtn({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={styles.smallBtn}>
      <Text style={styles.smallBtnText}>{label}</Text>
    </Pressable>
  );
}

function ActBtn({ label, onPress, primary }: { label: string; onPress: () => void; primary?: boolean }) {
  return (
    <Pressable onPress={onPress} style={[styles.actBtn, primary && styles.actPrimary]}>
      <Text style={[styles.actText, primary && styles.actPrimaryText]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.felt },
  topBar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingVertical: 4, gap: 8, backgroundColor: 'rgba(0,0,0,0.35)' },
  topText: { color: theme.text, fontWeight: '700' },
  status: { flex: 1, color: theme.gold, textAlign: 'center' },
  middle: { flex: 1, flexDirection: 'row' },
  side: { width: 104, alignItems: 'center', justifyContent: 'space-evenly', gap: 2, padding: 4, overflow: 'hidden' },
  center: { flex: 1, padding: 4 },
  table: { flex: 1, backgroundColor: 'rgba(255,255,255,0.06)', borderRadius: 16, marginTop: 4, borderWidth: 3, borderColor: 'rgba(122,72,35,0.85)' },
  tableContent: { flexDirection: 'row', flexWrap: 'wrap', padding: 6, gap: 6 },
  empty: { color: theme.muted, padding: 10 },
  meld: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.22)', borderRadius: 10, paddingHorizontal: 4, paddingTop: 8, paddingBottom: 6 },
  meldOwner: { color: theme.muted, fontSize: 10, marginRight: 2 },
  caption: { color: theme.muted, fontSize: 11 },
  okeyChip: { backgroundColor: theme.tile, fontWeight: '800', borderRadius: 4 },
  opp: { alignItems: 'center', padding: 4, gap: 3, borderRadius: 12, backgroundColor: 'rgba(0,0,0,0.3)', minWidth: 92, borderWidth: 2, borderColor: 'transparent' },
  oppH: { flexDirection: 'row', gap: 10, alignSelf: 'center', paddingVertical: 4 },
  oppActive: { borderColor: theme.gold },
  oppName: { color: theme.text, fontWeight: '800' },
  oppInfo: { color: theme.muted, fontSize: 12 },
  infoRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, gap: 10, paddingVertical: 4 },
  indicator: { alignItems: 'center' },
  meter: { flex: 1, gap: 2 },
  meterBox: { gap: 2 },
  meterText: { color: theme.text, fontSize: 12 },
  bar: { height: 5, backgroundColor: theme.feltDark, borderRadius: 3, overflow: 'hidden' },
  barFill: { height: 5 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, justifyContent: 'flex-end', maxWidth: '55%' },
  actBtn: { paddingVertical: 8, paddingHorizontal: 12, borderRadius: 10, backgroundColor: theme.feltLight },
  actPrimary: { backgroundColor: theme.gold },
  actText: { color: theme.text, fontWeight: '700' },
  actPrimaryText: { color: '#2b1e00' },
  rack: { overflow: 'hidden', borderTopWidth: 3, borderTopColor: '#3e200b', paddingTop: 12, paddingBottom: 6, paddingHorizontal: 6 },
  stagedRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 6 },
  stagedGroup: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.25)', borderRadius: 6, padding: 2 },
  stagedVal: { color: theme.gold, fontWeight: '800', marginHorizontal: 4 },
  handRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', minHeight: 50 },
  rackTools: { flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center', marginTop: 4 },
  smallBtn: { paddingVertical: 5, paddingHorizontal: 11, borderRadius: 8, backgroundColor: 'rgba(0,0,0,0.3)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' },
  smallBtnText: { color: theme.text, fontSize: 12, fontWeight: '700' },
});
