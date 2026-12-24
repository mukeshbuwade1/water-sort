import { Coin } from '@mukeshbuwade1/game-ui';
import { StyleSheet, View } from 'react-native';

import { type CoinPack } from '@/constants/shop';

type CoinPileProps = {
  count: CoinPack['pileCoins'];
};

const COIN_SIZE = 26;
const PILE_WIDTH = 66;
const PILE_HEIGHT = 42;

type CoinPosition = Readonly<{ left: number; top: number }>;

/** Each coin's (left, top); the bottom row comes first so the top row is drawn over it. */
const PILE_LAYOUTS: Readonly<Record<CoinPack['pileCoins'], readonly CoinPosition[]>> = {
  2: [
    { left: 10, top: 16 },
    { left: 30, top: 16 },
  ],
  3: [
    { left: 10, top: 16 },
    { left: 30, top: 16 },
    { left: 20, top: 0 },
  ],
  4: [
    { left: 0, top: 16 },
    { left: 20, top: 16 },
    { left: 40, top: 16 },
    { left: 20, top: 0 },
  ],
  5: [
    { left: 0, top: 16 },
    { left: 20, top: 16 },
    { left: 40, top: 16 },
    { left: 10, top: 0 },
    { left: 30, top: 0 },
  ],
};

/**
 * A small pile of 2 to 5 of the kit's coins in a fixed box, so bigger packs look bigger.
 * Decorative: hidden from screen readers.
 */
export function CoinPile({ count }: CoinPileProps) {
  return (
    <View aria-hidden style={styles.pile}>
      {PILE_LAYOUTS[count].map((position) => (
        <View key={`${position.left}-${position.top}`} style={[styles.coin, position]}>
          <Coin size={COIN_SIZE} />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  pile: {
    width: PILE_WIDTH,
    height: PILE_HEIGHT,
  },
  coin: {
    position: 'absolute',
  },
});
