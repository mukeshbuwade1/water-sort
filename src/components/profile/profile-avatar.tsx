import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View } from 'react-native';

import { GameColors, Gradients, Shadows } from '@/constants/theme';

const OUTER_SIZE = 80;
const EDGE_WIDTH = 2;
const RING_WIDTH = 4;
const DISC_SIZE = OUTER_SIZE - 2 * (EDGE_WIDTH + RING_WIDTH);
const GLYPH_SIZE = 48;

/**
 * The PROFILE panel's avatar: a gold-ringed violet disc with a white account glyph, the round
 * button look at a larger size. Decorative, so it is hidden from screen readers.
 */
export function ProfileAvatar() {
  return (
    <View aria-hidden style={styles.ring}>
      <LinearGradient colors={Gradients.violet} style={styles.disc}>
        <MaterialCommunityIcons name="account" size={GLYPH_SIZE} color={GameColors.white} />
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  ring: {
    width: OUTER_SIZE,
    height: OUTER_SIZE,
    padding: RING_WIDTH,
    borderRadius: OUTER_SIZE / 2,
    borderWidth: EDGE_WIDTH,
    borderColor: GameColors.goldEdge,
    backgroundColor: GameColors.gold,
    boxShadow: Shadows.raised,
  },
  disc: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: DISC_SIZE / 2,
    overflow: 'hidden',
  },
});
