import { StyleSheet, View } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';

import { TreasureChestIcon } from '@/components/daily-reward/treasure-chest-icon';
import { CANDY_CARD_RING, CandyCard } from '@/components/shop/candy-card';
import { ShopBadge } from '@/components/shop/shop-badge';
import { CandyBadge } from '@/components/ui/candy-badge';
import { CoinIcon } from '@/components/ui/coin-icon';
import { GameText } from '@/components/ui/game-text';
import { Opacity, Spacing } from '@/constants/theme';
import { type DailyRewardTile as TileView } from '@/game-ui/daily-reward-model';
import { useEntrance } from '@/game-ui/use-entrance';

type TileProps = {
  tile: TileView;
  /** This day was just claimed: its tick pops in (unless Reduce Motion is on). */
  pop: boolean;
};

type TreasureTileProps = TileProps & {
  /** The measured height of the Days 1-6 tiles (0 before layout); large text can grow them. */
  otherTileHeight: number;
};

/** Days 1 to 6 are at least this tall; Day 7 is `TREASURE_EXTRA_HEIGHT` taller. */
const TILE_MIN_HEIGHT = 84;
const TREASURE_EXTRA_HEIGHT = 8;
const COIN_SIZE = 24;
const TICK_SIZE = 28;
const CHEST_SIZE = 52;
const TICK_POP_FROM = 0.3;
const AMOUNT_MIN_FONT_SCALE = 0.6;

/** The tick that replaces the coin on a claimed day. It pops in only for the day just claimed. */
function ClaimedTick({ pop }: { pop: boolean }) {
  const reduceMotion = useReducedMotion();
  const entrance = useEntrance({ reduceMotion: !pop || reduceMotion, popFrom: TICK_POP_FROM });

  return (
    <Animated.View style={entrance}>
      <CandyBadge size={TICK_SIZE} variant="mint" icon="check-bold" />
    </Animated.View>
  );
}

/** The coin, or the tick once claimed. Its height stays the coin's, so a tick never moves text. */
function CoinSlot({ tile, pop }: TileProps) {
  return (
    <View style={styles.coinSlot}>
      {tile.state === 'claimed' ? (
        // Remounting when `pop` turns on replays the entrance even if the claim rendered first.
        <ClaimedTick key={pop ? 'pop' : 'still'} pop={pop} />
      ) : (
        <CoinIcon size={COIN_SIZE} />
      )}
    </View>
  );
}

function TileTag({ tile }: { tile: TileView }) {
  return tile.tag === null ? null : <ShopBadge text={tile.tag} />;
}

/**
 * Days 1 to 6: a violet candy tile with the day, its coin (a tick once claimed) and its amount. The
 * whole tile is one accessible element with the day's label; TODAY adds the gold ring and tag, NEXT
 * the tag, and a claimed day dims its text.
 */
export function DailyRewardTile({ tile, pop }: TileProps) {
  const isToday = tile.state === 'today';
  const textStyle = [styles.centredText, tile.state === 'claimed' ? styles.dimmed : null];

  return (
    <View
      accessible
      accessibilityRole="text"
      accessibilityLabel={tile.accessibilityLabel}
      style={styles.slot}>
      <CandyCard
        tone="violet"
        highlighted={isToday}
        style={[styles.card, isToday ? styles.ringOutside : null]}>
        <TileTag tile={tile} />
        <GameText variant="label" numberOfLines={1} adjustsFontSizeToFit style={textStyle}>
          {tile.dayLabel}
        </GameText>
        <CoinSlot tile={tile} pop={pop} />
        <GameText
          variant="body"
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={AMOUNT_MIN_FONT_SCALE}
          style={textStyle}>
          {tile.amountText}
        </GameText>
      </CandyCard>
    </View>
  );
}

/**
 * Day 7: a full-width pink treasure tile, at least `TREASURE_EXTRA_HEIGHT` taller than the others
 * at any text size, with the chest, DAY 7 and its coins, and the same state marks as the other days.
 */
export function TreasureTile({ tile, pop, otherTileHeight }: TreasureTileProps) {
  const isToday = tile.state === 'today';
  const dimmed = tile.state === 'claimed' ? styles.dimmed : null;
  const heightStyle = {
    minHeight: Math.max(TILE_MIN_HEIGHT, otherTileHeight) + TREASURE_EXTRA_HEIGHT,
  };

  return (
    <View accessible accessibilityRole="text" accessibilityLabel={tile.accessibilityLabel}>
      <CandyCard
        tone="pink"
        highlighted={isToday}
        style={[styles.treasureCard, heightStyle, isToday ? styles.ringOutside : null]}>
        <TileTag tile={tile} />
        <View style={styles.treasureRow}>
          <TreasureChestIcon size={CHEST_SIZE} />
          <View style={styles.treasureText}>
            <GameText variant="label" numberOfLines={1} style={dimmed}>
              {tile.dayLabel}
            </GameText>
            <View style={styles.treasureAmount}>
              <CoinSlot tile={tile} pop={pop} />
              <GameText
                variant="heading"
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={AMOUNT_MIN_FONT_SCALE}
                style={[styles.treasureAmountText, dimmed]}>
                {tile.amountText}
              </GameText>
            </View>
          </View>
        </View>
      </CandyCard>
    </View>
  );
}

const styles = StyleSheet.create({
  slot: {
    flex: 1,
  },
  card: {
    flexGrow: 1,
    minHeight: TILE_MIN_HEIGHT,
    alignItems: 'center',
    paddingTop: Spacing.three,
    paddingBottom: Spacing.half,
    paddingHorizontal: Spacing.one,
  },
  /** The gold ring is drawn outside the tile's own box, so TODAY keeps the same content size. */
  ringOutside: {
    margin: -CANDY_CARD_RING,
  },
  centredText: {
    alignSelf: 'stretch',
    textAlign: 'center',
  },
  dimmed: {
    opacity: Opacity.disabled,
  },
  coinSlot: {
    height: COIN_SIZE,
    minWidth: TICK_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  treasureCard: {
    justifyContent: 'center',
    paddingTop: Spacing.three,
    paddingBottom: Spacing.two,
    paddingHorizontal: Spacing.three,
  },
  treasureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.three,
  },
  treasureText: {
    flexShrink: 1,
  },
  treasureAmount: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
  },
  treasureAmountText: {
    flexShrink: 1,
  },
});
