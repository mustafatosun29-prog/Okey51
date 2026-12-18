// Resimli kurallar: örnek taşlarla seri, grup, çift, okey ve puanlama.
import React from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Color, OkeyInfo, Tile } from '../engine/tiles';
import { Felt } from './Decor';
import { TileView } from './TileView';
import { theme } from './theme';

let uid = -1;
const t = (color: Color, num: number): Tile => ({ id: uid--, color, num, fake: false });
const fake = (): Tile => ({ id: uid--, color: 'black', num: 0, fake: true });

// Örneklerde gösterge sarı 6, okey sarı 7
const OKEY: OkeyInfo = { color: 'yellow', num: 7 };
const IND = t('yellow', 6);

interface Example {
  tiles: Tile[];
  note: string;
  bad?: boolean;
  crossedIdx?: number;
}

interface Section {
  title: string;
  text: string[];
  examples?: Example[];
}

const SECTIONS: Section[] = [
  {
    title: 'Taşlar ve okey',
    text: [
      '106 taş var: dört renkte 1-13 arası sayılar ikişer adet ve 2 sahte okey.',
      'Ortadaki gösterge taşının bir fazlası okeydir. Gösterge 13 ise okey 1 olur.',
      'Okey her taşın yerine geçer (joker). Sahte okey ise okey taşının yerine geçer.',
    ],
    examples: [
      { tiles: [IND], note: 'Gösterge: sarı 6' },
      { tiles: [t('yellow', 7)], note: 'Okey: sarı 7 (joker)' },
      { tiles: [fake()], note: 'Sahte okey = sarı 7' },
    ],
  },
  {
    title: 'Dağıtım ve sıra',
    text: [
      '4 oyuncu oynar. Başlayan 15, diğerleri 14 taş alır. Başlayan çekmeden bir taş atar.',
      'Sıra sana gelince ortadaki desteden ya da soldaki oyuncunun attığı taştan bir tane alır, sonra bir taş atarsın.',
    ],
  },
  {
    title: 'Seri',
    text: ['Aynı renkte en az 3 ardışık sayı. 13\'ten sonra 1 gelebilir, ama 1\'den sonra 2 diye dönülmez.'],
    examples: [
      { tiles: [t('red', 9), t('red', 10), t('red', 11)], note: '9+10+11 = 30' },
      { tiles: [t('blue', 12), t('blue', 13), t('blue', 1)], note: '12-13-1 olur (1 = 14 puan)' },
      { tiles: [t('blue', 13), t('blue', 1), t('blue', 2)], note: '13-1-2 olmaz', bad: true },
      { tiles: [t('black', 4), t('yellow', 7), t('black', 6)], note: 'Okey 5 yerine geçer = 15' },
    ],
  },
  {
    title: 'Grup',
    text: ['Aynı sayıda, farklı renkte 3 ya da 4 taş. Aynı renk iki kez olmaz.'],
    examples: [
      { tiles: [t('red', 8), t('blue', 8), t('black', 8)], note: '8×3 = 24' },
      { tiles: [t('red', 11), t('blue', 11), t('black', 11), t('yellow', 11)], note: '11×4 = 44' },
      { tiles: [t('red', 5), t('red', 5), t('blue', 5)], note: 'Aynı renk tekrar olmaz', bad: true },
    ],
  },
  {
    title: 'Açmak: 51 seri ya da 26 çift',
    text: [
      'Seri ve gruplarının toplamı en az 51 ise elini açarsın.',
      'Çiftle açmak için çiftlerin toplamı en az 26 olmalı. Her çift tek taş değeri sayılır.',
      'Ekrandaki çubuklar açmak için kaç puanın kaldığını gösterir. "Öner" en iyi dizilimi kurar.',
    ],
    examples: [
      { tiles: [t('blue', 5), t('blue', 5)], note: '5-5 = 5' },
      { tiles: [t('black', 8), t('black', 8)], note: '8-8 = 8 · toplam 13' },
      { tiles: [t('red', 13), t('yellow', 7)], note: 'Okey her taşla çift olur = 13' },
    ],
  },
  {
    title: 'Katlamalı',
    text: [
      'Senden önce biri açtıysa, onun açış değerini geçmen gerekir. Örnek: biri 60 ile seri açtıysa sen en az 61 ile açarsın.',
      'Çiftte de katlama var: biri 30 ile çift açtıysa sen en az 31 ile açarsın.',
    ],
  },
  {
    title: 'Yerden almak',
    text: [
      'Soldaki oyuncunun attığı taşı alabilirsin. Henüz açmadıysan o taşı aynı tur açarken kullanmak zorundasın.',
      'Açamayacaksan "Geri koy" ile taşı bırakıp desteden çekersin.',
    ],
  },
  {
    title: 'İşlemek',
    text: [
      'Elini açtıktan sonra masadaki seri ve gruplara uyan taşlarını ekleyebilirsin (işleme).',
      'Çiftle açan da işleyebilir. Seriyle açan yeni per, çiftle açan yeni çift indirebilir.',
    ],
    examples: [{ tiles: [t('red', 9), t('red', 10), t('red', 11), t('red', 12)], note: 'Masadaki 9-10-11\'e 12 işlendi' }],
  },
  {
    title: 'Bitirmek ve puan',
    text: [
      'Elindeki tüm taşları indirip son taşı atan eli bitirir. Düşük puan iyidir.',
    ],
  },
];

const SCORES: [string, string, 'ok' | 'bad'][] = [
  ['Eli bitiren', '-100', 'ok'],
  ['Okeyle bitiren (son atılan taş okey)', '-200', 'ok'],
  ['Açmış ama bitirememiş', 'Eldeki sayıların toplamı', 'bad'],
  ['Elinde kalan her okey', '+100', 'bad'],
  ['Hiç açamayan', '200', 'bad'],
  ['Çiftle açan bitirirse', 'Diğerlerinin cezası 2 kat', 'bad'],
];

export function RulesContent() {
  const { width } = useWindowDimensions();
  const tile = Math.max(28, Math.min(40, width / 26));
  const twoCol = width > 700;
  return (
    <View style={[styles.grid, twoCol && styles.gridTwo]}>
      {SECTIONS.map((s) => (
        <View key={s.title} style={[styles.card, twoCol && styles.cardHalf]}>
          <Text style={styles.h}>{s.title}</Text>
          {s.text.map((p) => (
            <Text key={p} style={styles.p}>
              {p}
            </Text>
          ))}
          {s.examples && (
            <View style={styles.examples}>
              {s.examples.map((ex, i) => (
                <View key={i} style={styles.example}>
                  <View style={styles.tiles}>
                    {ex.tiles.map((tl, k) => (
                      <TileView key={tl.id} tile={tl} okey={OKEY} size={tile} crossed={ex.bad && k === ex.tiles.length - 1} />
                    ))}
                  </View>
                  <Text style={[styles.note, ex.bad && { color: theme.danger }]}>{ex.note}</Text>
                </View>
              ))}
            </View>
          )}
          {s.title === 'Bitirmek ve puan' && (
            <View style={{ marginTop: 6 }}>
              {SCORES.map(([who, pts, tone]) => (
                <View key={who} style={styles.scoreRow}>
                  <Text style={styles.scoreWho}>{who}</Text>
                  <Text style={[styles.scorePts, { color: tone === 'ok' ? theme.ok : theme.danger }]}>{pts}</Text>
                </View>
              ))}
            </View>
          )}
        </View>
      ))}
    </View>
  );
}

export function RulesModal({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  return (
    <Modal visible={visible} animationType="slide" supportedOrientations={['landscape', 'portrait']} onRequestClose={onClose}>
      <View style={{ flex: 1 }}>
        <Felt />
        <View style={styles.bar}>
          <Text style={styles.title}>Nasıl oynanır?</Text>
          <Pressable onPress={onClose} style={styles.close}>
            <Text style={styles.closeText}>Kapat</Text>
          </Pressable>
        </View>
        <ScrollView contentContainerStyle={{ padding: 12, paddingBottom: 40 }}>
          <RulesContent />
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 8, backgroundColor: 'rgba(0,0,0,0.35)' },
  title: { flex: 1, color: theme.gold, fontSize: 22, fontWeight: '900' },
  close: { backgroundColor: theme.gold, borderRadius: 10, paddingHorizontal: 16, paddingVertical: 8 },
  closeText: { color: '#2b1e00', fontWeight: '800' },
  grid: { gap: 10 },
  gridTwo: { flexDirection: 'row', flexWrap: 'wrap' },
  card: { backgroundColor: 'rgba(5,30,22,0.72)', borderRadius: 14, padding: 14, borderWidth: 1, borderColor: 'rgba(242,193,78,0.25)' },
  cardHalf: { width: '49.3%' },
  h: { color: theme.gold, fontSize: 18, fontWeight: '900', marginBottom: 6 },
  p: { color: theme.text, fontSize: 15, lineHeight: 21, marginBottom: 4 },
  examples: { flexDirection: 'row', flexWrap: 'wrap', gap: 14, marginTop: 10 },
  example: { alignItems: 'center', gap: 6 },
  tiles: { flexDirection: 'row', paddingTop: 6 },
  note: { color: theme.muted, fontSize: 13, fontWeight: '700' },
  scoreRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 5, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.08)' },
  scoreWho: { color: theme.text, fontSize: 14, flex: 1 },
  scorePts: { fontSize: 14, fontWeight: '900' },
});
