import React from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { GameState, totals } from '../engine/game';
import { theme } from './theme';

interface Props {
  state: GameState;
  visible: boolean;
  onClose?: () => void;
  onNext?: () => void;
  onNewGame?: () => void;
}

export function ScoreBoard({ state, visible, onClose, onNext, onNewGame }: Props) {
  const tot = totals(state);
  const best = Math.min(...tot);
  const over = state.phase === 'gameOver';
  const showResult = (state.phase === 'handOver' || over) && state.result;
  return (
    <Modal visible={visible} transparent animationType="fade" supportedOrientations={['landscape', 'portrait']}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <ScrollView>
            {showResult && (
              <Text style={styles.headline}>
                {state.result!.finisher === null
                  ? 'Deste bitti, kimse bitiremedi'
                  : `${state.players[state.result!.finisher].name} ${state.result!.okeyFinish ? 'okeyle ' : ''}${
                      state.result!.pairsFinish ? 'çiftle ' : ''
                    }bitirdi`}
              </Text>
            )}
            {over && (
              <Text style={styles.winner}>
                Kazanan: {state.players.filter((_, i) => tot[i] === best).map((p) => p.name).join(', ')}
              </Text>
            )}
            <View style={styles.row}>
              <Text style={[styles.cell, styles.head, styles.first]}>El</Text>
              {state.players.map((p) => (
                <Text key={p.name} style={[styles.cell, styles.head]}>
                  {p.name}
                </Text>
              ))}
            </View>
            {state.history.map((h, k) => (
              <View key={k} style={styles.row}>
                <Text style={[styles.cell, styles.first]}>{k + 1}</Text>
                {h.map((v, i) => (
                  <Text key={i} style={[styles.cell, v < 0 && { color: theme.ok }]}>
                    {v}
                  </Text>
                ))}
              </View>
            ))}
            <View style={[styles.row, styles.totalRow]}>
              <Text style={[styles.cell, styles.first, styles.head]}>Toplam</Text>
              {tot.map((v, i) => (
                <Text key={i} style={[styles.cell, styles.head, v === best && { color: theme.gold }]}>
                  {v}
                </Text>
              ))}
            </View>
            {showResult && (
              <View style={{ marginTop: 10 }}>
                {state.players.map((p, i) => (
                  <Text key={i} style={styles.reason}>
                    {p.name}: {state.result!.reasons[i]} → {state.result!.scores[i]}
                  </Text>
                ))}
              </View>
            )}
            <Text style={styles.small}>
              {state.handNo}/{state.totalHands}. el · düşük puan kazanır
            </Text>
          </ScrollView>
          <View style={styles.buttons}>
            {onClose && (
              <Pressable style={styles.btn} onPress={onClose}>
                <Text style={styles.btnText}>Kapat</Text>
              </Pressable>
            )}
            {onNext && (
              <Pressable style={[styles.btn, styles.primary]} onPress={onNext}>
                <Text style={[styles.btnText, styles.primaryText]}>Sonraki el</Text>
              </Pressable>
            )}
            {onNewGame && (
              <Pressable style={[styles.btn, styles.primary]} onPress={onNewGame}>
                <Text style={[styles.btnText, styles.primaryText]}>Yeni oyun</Text>
              </Pressable>
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center' },
  card: { backgroundColor: theme.feltDark, borderRadius: 16, padding: 18, width: '86%', maxWidth: 620, maxHeight: '90%' },
  headline: { color: theme.gold, fontSize: 20, fontWeight: '800', marginBottom: 6, textAlign: 'center' },
  winner: { color: theme.ok, fontSize: 18, fontWeight: '800', marginBottom: 8, textAlign: 'center' },
  row: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: '#244e4c', paddingVertical: 4 },
  totalRow: { borderBottomWidth: 0, borderTopWidth: 2, borderTopColor: theme.gold },
  cell: { flex: 1, color: theme.text, textAlign: 'center' },
  first: { flex: 0.6 },
  head: { fontWeight: '800' },
  reason: { color: theme.muted, fontSize: 13 },
  small: { color: theme.muted, fontSize: 12, marginTop: 8, textAlign: 'center' },
  buttons: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 12 },
  btn: { paddingVertical: 10, paddingHorizontal: 18, borderRadius: 10, backgroundColor: theme.feltLight },
  btnText: { color: theme.text, fontWeight: '700' },
  primary: { backgroundColor: theme.gold },
  primaryText: { color: '#2b1e00' },
});
