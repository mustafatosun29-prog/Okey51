// Masa çuhası, ahşap ıstaka ve oyuncu avatarları.
import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View, ViewStyle } from 'react-native';
import Svg, { Circle, Defs, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { TileBack } from './TileView';
import { theme } from './theme';

/** Çuha: ortası aydınlık, kenarları koyu, ince dokulu. */
export function Felt({ style }: { style?: ViewStyle }) {
  const lines: string[] = [];
  for (let i = -40; i < 140; i += 2.2) lines.push(`M${i} 0 L${i + 40} 100`);
  return (
    <View style={[StyleSheet.absoluteFill, style]} pointerEvents="none">
      <Svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
        <Defs>
          <RadialGradient id="felt" cx="50%" cy="45%" r="70%">
            <Stop offset="0" stopColor="#1f7a5c" />
            <Stop offset="0.6" stopColor="#145c45" />
            <Stop offset="1" stopColor="#0a3528" />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width="100" height="100" fill="url(#felt)" />
        <G opacity={0.05}>
          <Path d={lines.join(' ')} stroke="#ffffff" strokeWidth={0.25} />
        </G>
      </Svg>
    </View>
  );
}

/** Ahşap ıstaka zemini: sıcak kahve tonları ve damar çizgileri. */
export function Wood({ style }: { style?: ViewStyle }) {
  const grains: string[] = [];
  for (let i = 0; i < 14; i++) {
    const y = 4 + i * 7;
    grains.push(`M0 ${y} C 25 ${y - 3}, 50 ${y + 4}, 75 ${y - 1} S 100 ${y + 2}, 100 ${y}`);
  }
  return (
    <View style={[StyleSheet.absoluteFill, style]} pointerEvents="none">
      <Svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
        <Defs>
          <LinearGradient id="wood" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#9a6236" />
            <Stop offset="0.5" stopColor="#7a4823" />
            <Stop offset="1" stopColor="#5a3216" />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100" height="100" fill="url(#wood)" />
        <Path d={grains.join(' ')} stroke="#3e200b" strokeWidth={0.35} fill="none" opacity={0.35} />
        <Rect x="0" y="0" width="100" height="2.5" fill="#c08552" opacity={0.7} />
      </Svg>
    </View>
  );
}

const AVATAR_COLORS = ['#f2c14e', '#e86a5c', '#5aa9e6', '#a98be0'];

/** Basit, özgün oyuncu avatarı: renkli halka, baş ve omuz silueti. */
export function Avatar({ idx, size = 40, active }: { idx: number; size?: number; active?: boolean }) {
  const pulse = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!active) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: 700, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [active, pulse]);
  const c = AVATAR_COLORS[idx % AVATAR_COLORS.length];
  return (
    <View style={{ width: size, height: size }}>
      {active && (
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            { borderRadius: size / 2, borderWidth: 3, borderColor: theme.gold, opacity: pulse, transform: [{ scale: 1.15 }] },
          ]}
        />
      )}
      <Svg width={size} height={size} viewBox="0 0 40 40">
        <Defs>
          <RadialGradient id={`av${idx}`} cx="40%" cy="35%" r="70%">
            <Stop offset="0" stopColor="#ffffff" stopOpacity={0.35} />
            <Stop offset="1" stopColor="#000000" stopOpacity={0.15} />
          </RadialGradient>
        </Defs>
        <Circle cx="20" cy="20" r="19" fill={c} />
        <Circle cx="20" cy="16" r="7" fill="#fff6e6" />
        <Path d="M8 33 C 10 24, 30 24, 32 33 Z" fill="#fff6e6" />
        <Circle cx="20" cy="20" r="19" fill={`url(#av${idx})`} stroke="#ffffff" strokeWidth={1.5} />
      </Svg>
    </View>
  );
}

/** Rakibin önündeki küçük ıstaka: kapalı taşlar. */
export function MiniRack({ count, size = 10 }: { count: number; size?: number }) {
  const shown = Math.min(count, 15);
  return (
    <View style={styles.miniRack}>
      <Wood />
      <View style={{ flexDirection: 'row', paddingHorizontal: 3, paddingTop: 3, paddingBottom: 2 }}>
        {Array.from({ length: shown }).map((_, i) => (
          <View key={i} style={{ marginLeft: i === 0 ? 0 : -size * 0.35 }}>
            <TileBack size={size} />
          </View>
        ))}
      </View>
    </View>
  );
}

export function Chip({ text, tone = 'muted' }: { text: string; tone?: 'muted' | 'ok' | 'gold' }) {
  const bg = tone === 'ok' ? 'rgba(127,217,139,0.18)' : tone === 'gold' ? 'rgba(242,193,78,0.2)' : 'rgba(0,0,0,0.25)';
  const fg = tone === 'ok' ? theme.ok : tone === 'gold' ? theme.gold : theme.muted;
  return (
    <View style={[styles.chip, { backgroundColor: bg }]}>
      <Text style={[styles.chipText, { color: fg }]}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  miniRack: { borderRadius: 4, overflow: 'hidden', alignSelf: 'center' },
  chip: { borderRadius: 10, paddingHorizontal: 7, paddingVertical: 2 },
  chipText: { fontSize: 11, fontWeight: '800' },
});
