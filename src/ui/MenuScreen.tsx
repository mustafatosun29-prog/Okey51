import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { theme } from './theme';

const HAND_OPTIONS = [1, 3, 5, 7, 9, 11];

export function MenuScreen({ onStart }: { onStart: (hands: number) => void }) {
  const [hands, setHands] = useState(5);
  const [rules, setRules] = useState(false);
  return (
    <ScrollView contentContainerStyle={styles.wrap}>
      <Text style={styles.title}>51 Okey</Text>
      <Text style={styles.sub}>Bilgisayara karşı, internetsiz</Text>

      <Text style={styles.label}>Kaç el oynansın?</Text>
      <View style={styles.row}>
        {HAND_OPTIONS.map((n) => (
          <Pressable key={n} onPress={() => setHands(n)} style={[styles.chip, hands === n && styles.chipOn]}>
            <Text style={[styles.chipText, hands === n && styles.chipTextOn]}>{n}</Text>
          </Pressable>
        ))}
      </View>

      <Pressable style={styles.start} onPress={() => onStart(hands)}>
        <Text style={styles.startText}>Oyuna başla</Text>
      </Pressable>
      <Pressable onPress={() => setRules((r) => !r)}>
        <Text style={styles.link}>{rules ? 'Kuralları gizle' : 'Kurallar'}</Text>
      </Pressable>
      {rules && (
        <View style={styles.rules}>
          {RULES.map((r) => (
            <Text key={r} style={styles.rule}>
              • {r}
            </Text>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

export const RULES = [
  '106 taş, 4 oyuncu. Başlayan 15, diğerleri 14 taş alır. Göstergenin bir fazlası okeydir.',
  'Seri (aynı renk sıralı) ve grup (aynı sayı farklı renk) toplamı en az 51 ise açarsın.',
  'Çiftle açmak için çiftlerin toplamı en az 26 olmalı. Her çift tek taş değeri sayılır (5-5 ve 8-8 = 13).',
  'Katlamalı: senden önce açan olduysa onun değerini geçmen gerekir. Çiftte de katlama var.',
  'Soldakinin attığı taşı yerden alabilirsin; açmadıysan o taşla aynı tur açmalısın.',
  'Açtıktan sonra masadaki perlere taş işleyebilirsin. Çiftle açan da işleyebilir.',
  'Biten -100, okeyle biten -200 alır. Diğerleri elindeki sayılar kadar ceza yer.',
  'Hiç açamayan 200, elinde okey kalan her okey için 100 ceza alır.',
  'Çiftle bitirilirse diğerlerinin cezası 2 katıdır. En düşük toplam puan kazanır.',
];

const styles = StyleSheet.create({
  wrap: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: theme.felt },
  title: { fontSize: 44, fontWeight: '900', color: theme.gold, letterSpacing: 2 },
  sub: { color: theme.muted, marginBottom: 24 },
  label: { color: theme.text, fontSize: 16, marginBottom: 8 },
  row: { flexDirection: 'row', gap: 8, marginBottom: 20 },
  chip: { paddingVertical: 10, paddingHorizontal: 16, borderRadius: 10, backgroundColor: theme.feltLight },
  chipOn: { backgroundColor: theme.gold },
  chipText: { color: theme.text, fontSize: 18, fontWeight: '700' },
  chipTextOn: { color: '#2b1e00' },
  start: { backgroundColor: theme.gold, paddingVertical: 14, paddingHorizontal: 40, borderRadius: 14, marginBottom: 12 },
  startText: { fontSize: 20, fontWeight: '800', color: '#2b1e00' },
  link: { color: theme.muted, textDecorationLine: 'underline', padding: 8 },
  rules: { maxWidth: 640, marginTop: 8 },
  rule: { color: theme.text, marginBottom: 6, lineHeight: 20 },
});
