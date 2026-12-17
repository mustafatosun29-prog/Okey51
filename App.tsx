import { StatusBar } from 'expo-status-bar';
import React, { useState } from 'react';
import { StyleSheet } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { GameScreen } from './src/ui/GameScreen';
import { MenuScreen } from './src/ui/MenuScreen';
import { theme } from './src/ui/theme';

export default function App() {
  const [hands, setHands] = useState<number | null>(null);
  const [gameKey, setGameKey] = useState(0);
  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.root} edges={['left', 'right', 'bottom']}>
        <StatusBar hidden />
        {hands === null ? (
          <MenuScreen
            onStart={(n) => {
              setGameKey((k) => k + 1);
              setHands(n);
            }}
          />
        ) : (
          <GameScreen key={gameKey} hands={hands} onExit={() => setHands(null)} />
        )}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.felt },
});
