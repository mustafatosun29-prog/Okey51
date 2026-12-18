import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, G, LinearGradient, Path, Polygon, Rect, Stop } from 'react-native-svg';
import { OkeyInfo, Tile, isWild } from '../engine/tiles';
import { theme, tileColor } from './theme';

interface Props {
  tile: Tile;
  okey: OkeyInfo;
  size?: number; // genişlik
  selected?: boolean;
  dim?: boolean;
  /** Perde gösterilirken okeyin temsil ettiği sayı */
  showAs?: { color: Tile['color']; num: number };
  onPress?: () => void;
  testID?: string;
  /** Kural ekranında "geçersiz" göstermek için */
  crossed?: boolean;
}

const RATIO = 1.42;

/** Fildişi taş gövdesi: gradyan yüzey, alt kalınlık, üstte parlama. */
export function TileBody({ w, h, glow }: { w: number; h: number; glow?: string }) {
  const r = w * 0.16;
  const edge = Math.max(3, h * 0.07);
  return (
    <Svg width={w} height={h} style={StyleSheet.absoluteFill}>
      <Defs>
        <LinearGradient id="tileFace" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#fffdf6" />
          <Stop offset="0.55" stopColor="#f8f0dc" />
          <Stop offset="1" stopColor="#eadcb8" />
        </LinearGradient>
        <LinearGradient id="tileEdge" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#cdbb90" />
          <Stop offset="1" stopColor="#a48d5c" />
        </LinearGradient>
      </Defs>
      <Rect x={0.5} y={edge * 0.6} width={w - 1} height={h - edge * 0.6 - 0.5} rx={r} fill="url(#tileEdge)" />
      <Rect x={0.5} y={0.5} width={w - 1} height={h - edge} rx={r} fill="url(#tileFace)" stroke={glow ?? '#d8c9a2'} strokeWidth={glow ? 2.5 : 1} />
      <Rect x={w * 0.12} y={h * 0.05} width={w * 0.76} height={h * 0.08} rx={h * 0.04} fill="#ffffff" opacity={0.7} />
    </Svg>
  );
}

function star(cx: number, cy: number, R: number, r: number, n = 8) {
  const pts: string[] = [];
  for (let i = 0; i < n * 2; i++) {
    const a = (Math.PI / n) * i - Math.PI / 2;
    const rad = i % 2 === 0 ? R : r;
    pts.push(`${cx + rad * Math.cos(a)},${cy + rad * Math.sin(a)}`);
  }
  return pts.join(' ');
}

/** Sahte okey: sekiz köşeli yıldız amblemi. */
function FakeEmblem({ size, color }: { size: number; color: string }) {
  const s = size * 0.62;
  return (
    <Svg width={s} height={s}>
      <Polygon points={star(s / 2, s / 2, s * 0.48, s * 0.26)} fill={color} />
      <Polygon points={star(s / 2, s / 2, s * 0.26, s * 0.14)} fill="#fffaf0" />
    </Svg>
  );
}

/** Rengin altındaki küçük işaret: halkalı nokta. */
function Mark({ size, color }: { size: number; color: string }) {
  const s = size * 0.24;
  return (
    <Svg width={s} height={s}>
      <Rect x={s * 0.1} y={s * 0.1} width={s * 0.8} height={s * 0.8} rx={s * 0.4} fill="none" stroke={color} strokeWidth={s * 0.14} />
      <Rect x={s * 0.32} y={s * 0.32} width={s * 0.36} height={s * 0.36} rx={s * 0.18} fill={color} />
    </Svg>
  );
}

export function TileView({ tile, okey, size = 40, selected, dim, showAs, onPress, testID, crossed }: Props) {
  const h = size * RATIO;
  const wild = isWild(tile, okey);
  const color = tile.fake ? tileColor[okey.color] : tileColor[tile.color];
  const glow = selected ? theme.gold : wild ? '#e0a92e' : undefined;
  const asLabel = showAs && (wild || tile.fake) ? (showAs.num === 14 ? 1 : showAs.num) : null;
  const body = (
    <View
      style={[
        { width: size, height: h, marginHorizontal: size * 0.03 },
        { transform: [{ translateY: selected ? -size * 0.28 : 0 }], opacity: dim ? 0.4 : 1 },
        selected && styles.selShadow,
      ]}
    >
      <TileBody w={size} h={h} glow={glow} />
      <View style={[styles.face, { paddingBottom: h * 0.08 }]}>
        {tile.fake ? (
          <FakeEmblem size={size} color={color} />
        ) : (
          <>
            <Text
              style={[
                styles.num,
                { color, fontSize: size * 0.56, lineHeight: size * 0.66, textShadowColor: 'rgba(255,255,255,0.9)' },
              ]}
            >
              {tile.num}
            </Text>
            <Mark size={size} color={color} />
          </>
        )}
      </View>
      {wild && (
        <View style={[styles.ribbon, { top: -size * 0.08, paddingHorizontal: size * 0.06, borderRadius: size * 0.1 }]}>
          <Text style={[styles.ribbonText, { fontSize: Math.max(7, size * 0.2) }]}>OKEY</Text>
        </View>
      )}
      {asLabel !== null && showAs && (
        <View style={[styles.asBadge, { borderColor: tileColor[showAs.color], bottom: -size * 0.1 }]}>
          <Text style={[styles.asText, { fontSize: Math.max(8, size * 0.26), color: tileColor[showAs.color] }]}>{asLabel}</Text>
        </View>
      )}
      {crossed && (
        <Svg width={size} height={h} style={StyleSheet.absoluteFill}>
          <Path d={`M${size * 0.15} ${h * 0.15} L${size * 0.85} ${h * 0.8} M${size * 0.85} ${h * 0.15} L${size * 0.15} ${h * 0.8}`} stroke="#d33a2f" strokeWidth={size * 0.08} strokeLinecap="round" opacity={0.85} />
        </Svg>
      )}
    </View>
  );
  if (!onPress) return body;
  return (
    <Pressable onPress={onPress} hitSlop={2} testID={testID}>
      {body}
    </Pressable>
  );
}

/** Taşın arkası: deniz yeşili, eşkenar dörtgen desenli. */
export function TileBack({ size = 40, label }: { size?: number; label?: string }) {
  const h = size * RATIO;
  const r = size * 0.16;
  const edge = Math.max(3, h * 0.07);
  const diamonds: string[] = [];
  const step = size / 4;
  for (let y = step; y < h - edge - step / 2; y += step) {
    for (let x = step; x < size - step / 2; x += step) {
      diamonds.push(`M${x} ${y - step * 0.35} L${x + step * 0.35} ${y} L${x} ${y + step * 0.35} L${x - step * 0.35} ${y} Z`);
    }
  }
  return (
    <View style={{ width: size, height: h, marginHorizontal: size * 0.03 }}>
      <Svg width={size} height={h} style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id="backFace" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor="#3c9a8f" />
            <Stop offset="1" stopColor="#1f6a62" />
          </LinearGradient>
        </Defs>
        <Rect x={0.5} y={edge * 0.6} width={size - 1} height={h - edge * 0.6 - 0.5} rx={r} fill="#164c46" />
        <Rect x={0.5} y={0.5} width={size - 1} height={h - edge} rx={r} fill="url(#backFace)" stroke="#bfe3d9" strokeWidth={1.5} />
        <G opacity={0.25}>
          <Path d={diamonds.join(' ')} fill="#e8fff8" />
        </G>
      </Svg>
      {label ? (
        <View style={[StyleSheet.absoluteFill, styles.backLabelWrap]}>
          <View style={styles.backLabel}>
            <Text style={[styles.backText, { fontSize: size * 0.32 }]}>{label}</Text>
          </View>
        </View>
      ) : null}
    </View>
  );
}

/** Desteyi kat kat göster. */
export function StackView({ size, count }: { size: number; count: number }) {
  const layers = Math.min(4, Math.max(1, Math.ceil(count / 12)));
  return (
    <View style={{ width: size + layers * 3, height: size * RATIO + layers * 3 }}>
      {Array.from({ length: layers }).map((_, i) => (
        <View key={i} style={{ position: 'absolute', left: (layers - 1 - i) * 3, top: (layers - 1 - i) * 3 }}>
          <TileBack size={size} label={i === layers - 1 ? String(count) : undefined} />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  face: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  num: { fontWeight: '900', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 0 },
  selShadow: { shadowColor: '#f2c14e', shadowOpacity: 0.8, shadowRadius: 8, shadowOffset: { width: 0, height: 0 } },
  ribbon: { position: 'absolute', alignSelf: 'center', backgroundColor: '#f2c14e', borderWidth: 1, borderColor: '#9a6b00' },
  ribbonText: { fontWeight: '900', color: '#3a2a00', letterSpacing: 0.5 },
  asBadge: { position: 'absolute', right: -3, backgroundColor: '#fffaf0', borderWidth: 1.5, borderRadius: 8, paddingHorizontal: 3 },
  asText: { fontWeight: '900' },
  backLabelWrap: { alignItems: 'center', justifyContent: 'center' },
  backLabel: { backgroundColor: 'rgba(0,0,0,0.45)', borderRadius: 6, paddingHorizontal: 4 },
  backText: { color: '#fff', fontWeight: '900' },
});
