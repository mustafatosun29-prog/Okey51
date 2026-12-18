import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Color, OkeyInfo, Tile } from '../engine/tiles';
import { Felt } from './Decor';
import { RulesModal } from './RulesView';
import { TileView } from './TileView';
import { theme } from './theme';

const HAND_OPTIONS = [1, 3, 5, 7, 9, 11];
const HERO_OKEY: OkeyInfo = { color: 'red', num: 1 };
const HERO: Tile[] = (
  [
    ['yellow', 5],
    ['black', 5],
    ['blue', 5],
    ['red', 1],
    ['red', 11],
    ['red', 12],
    ['red', 13],
  ] as [Color, number][]
).map(([color, num], i) => ({ id: -100 - i, color, num, fake: false }));

export function MenuScreen({ onStart }: { onStart: (hands: number) => void }) {
  const [hands, setHands] = useState(5);
  const [rules, setRules] = useState(false);
  const { width, height } = useWindowDimensions();
  const tile = Math.max(36, Math.min(60, Math.min(width / 14, height / 6.5)));
  return (
    <View style={{ flex: 1 }}>
      <Felt />
      <ScrollView contentContainerStyle={styles.wrap}>
        <View style={[styles.hero, { height: tile * 1.9 }]}>
          {HERO.map((t, i) => {
            const mid = (HERO.length - 1) / 2;
            const off = i - mid;
            return (
              <View
                key={t.id}
                style={{
                  marginHorizontal: -tile * 0.1,
                  transform: [{ translateY: Math.abs(off) * tile * 0.09 }, { rotate: `${off * 7}deg` }],
                }}
              >
                <TileView tile={t} okey={HERO_OKEY} size={tile} />
              </View>
            );
          })}
        </View>
        <Text style={styles.title}>51 Okey</Text>
        <Text style={styles.sub}>Bilgisayara karşı · internetsiz · 4 kişilik masa</Text>

        <View style={styles.panel}>
          <Text style={styles.label}>Kaç el oynansın?</Text>
          <View style={styles.row}>
            {HAND_OPTIONS.map((n) => (
              <Pressable key={n} onPress={() => setHands(n)} style={[styles.chip, hands === n && styles.chipOn]}>
                <Text style={[styles.chipText, hands === n && styles.chipTextOn]}>{n}</Text>
              </Pressable>
            ))}
          </View>
          <View style={styles.row}>
            <Pressable style={styles.start} onPress={() => onStart(hands)}>
              <Text style={styles.startText}>Oyuna başla</Text>
            </Pressable>
            <Pressable style={styles.secondary} onPress={() => setRules(true)}>
              <Text style={styles.secondaryText}>Nasıl oynanır?</Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
      <RulesModal visible={rules} onClose={() => setRules(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', padding: 16 },
  hero: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', marginBottom: 4 },
  title: {
    fontSize: 46,
    fontWeight: '900',
    color: theme.gold,
    letterSpacing: 1,
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 0, height: 3 },
    textShadowRadius: 6,
  },
  sub: { color: theme.muted, marginBottom: 14, fontSize: 15 },
  panel: { backgroundColor: 'rgba(5,30,22,0.6)', borderRadius: 18, padding: 16, alignItems: 'center', borderWidth: 1, borderColor: 'rgba(242,193,78,0.3)' },
  label: { color: theme.text, fontSize: 16, marginBottom: 8, fontWeight: '700' },
  row: { flexDirection: 'row', gap: 8, marginBottom: 12, flexWrap: 'wrap', justifyContent: 'center' },
  chip: { minWidth: 48, alignItems: 'center', paddingVertical: 10, paddingHorizontal: 14, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.08)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.15)' },
  chipOn: { backgroundColor: theme.gold, borderColor: theme.gold },
  chipText: { color: theme.text, fontSize: 18, fontWeight: '800' },
  chipTextOn: { color: '#2b1e00' },
  start: { backgroundColor: theme.gold, paddingVertical: 14, paddingHorizontal: 36, borderRadius: 14 },
  startText: { fontSize: 19, fontWeight: '900', color: '#2b1e00' },
  secondary: { paddingVertical: 14, paddingHorizontal: 24, borderRadius: 14, borderWidth: 2, borderColor: theme.gold },
  secondaryText: { fontSize: 17, fontWeight: '800', color: theme.gold },
});
