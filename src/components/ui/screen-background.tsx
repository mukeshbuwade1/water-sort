import { LinearGradient } from 'expo-linear-gradient';
import { type PropsWithChildren } from 'react';
import { StyleSheet } from 'react-native';

import { Gradients } from '@/constants/theme';

/** Full-bleed deep-violet gradient that every game screen sits on. */
export function ScreenBackground({ children }: PropsWithChildren) {
  return (
    <LinearGradient
      colors={Gradients.background}
      start={{ x: 0.5, y: 0 }}
      end={{ x: 0.5, y: 1 }}
      style={styles.fill}>
      {children}
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
});
