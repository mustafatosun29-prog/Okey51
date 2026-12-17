import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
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
}

export function TileView({ tile, okey, size = 40, selected, dim, showAs, onPress, testID }: Props) {
  const h = size * 1.38;
  const wild = isWild(tile, okey);
  const color = tile.fake ? tileColor[okey.color] : tileColor[tile.color];
  const label = tile.fake ? '★' : String(tile.num);
  const body = (
    <View
      style={[
        styles.tile,
        {
          width: size,
          height: h,
          borderRadius: size * 0.16,
          transform: [{ translateY: selected ? -size * 0.25 : 0 }],
          opacity: dim ? 0.45 : 1,
        },
        selected && styles.selected,
      ]}
    >
      <Text style={[styles.num, { color, fontSize: size * 0.52 }]}>{label}</Text>
      {!(showAs && (wild || tile.fake)) && <View style={[styles.dot, { backgroundColor: color, width: size * 0.2, height: size * 0.2, borderRadius: size * 0.1 }]} />}
      {wild && (
        <View style={[styles.badge, { borderRadius: size * 0.12 }]}>
          <Text style={[styles.badgeText, { fontSize: size * 0.22 }]}>OKEY</Text>
        </View>
      )}
      {showAs && (wild || tile.fake) && (
        <Text style={[styles.as, { fontSize: size * 0.22, color: tileColor[showAs.color] }]}>
          ={showAs.num === 14 ? 1 : showAs.num}
        </Text>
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

export function TileBack({ size = 40, label }: { size?: number; label?: string }) {
  return (
    <View style={[styles.back, { width: size, height: size * 1.38, borderRadius: size * 0.16 }]}>
      {label ? <Text style={[styles.backText, { fontSize: size * 0.34 }]}>{label}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  tile: {
    backgroundColor: theme.tile,
    borderWidth: 1,
    borderColor: theme.tileEdge,
    borderBottomWidth: 4,
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 1.5,
  },
  selected: {
    borderColor: theme.gold,
    borderWidth: 2,
    borderBottomWidth: 4,
  },
  num: { fontWeight: '800' },
  dot: { marginTop: 2 },
  badge: {
    position: 'absolute',
    top: 2,
    paddingHorizontal: 2,
    backgroundColor: theme.gold,
  },
  badgeText: { fontWeight: '800', color: '#3a2a00' },
  as: { position: 'absolute', bottom: 2, fontWeight: '700' },
  back: {
    backgroundColor: '#2f7d77',
    borderWidth: 2,
    borderColor: '#bfe3d9',
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 1.5,
  },
  backText: { color: '#fff', fontWeight: '800' },
});
