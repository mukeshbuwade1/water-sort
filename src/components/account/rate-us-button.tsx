import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { type AccountPlacement } from '@/account';
import { AccountNote } from '@/components/account/account-note';
import { PillButton } from '@/components/ui/pill-button';
import { Spacing } from '@/constants/theme';
import {
  PLAY_STORE_FAILED_TEXT,
  RATE_US_ACCESSIBILITY_LABEL,
  RATE_US_LABEL,
} from '@/game-ui/account-model';
import { openPlayStoreListing } from '@/prompts';

/** RATE US, the full card width: opens the Play Store listing, or says it could not. */
export function RateUsButton({ placement }: { placement: Exclude<AccountPlacement, 'prompt'> }) {
  const [hasFailed, setHasFailed] = useState(false);

  function rate() {
    setHasFailed(false);
    // openPlayStoreListing never rejects; the catch only satisfies the promise rules.
    openPlayStoreListing(placement)
      .then((isOpened) => {
        setHasFailed(!isOpened);
        return undefined;
      })
      .catch(() => undefined);
  }

  return (
    <View style={styles.block}>
      <PillButton
        size="md"
        variant="violet"
        icon="star"
        label={RATE_US_LABEL}
        accessibilityLabel={RATE_US_ACCESSIBILITY_LABEL}
        onPress={rate}
      />
      {hasFailed ? <AccountNote text={PLAY_STORE_FAILED_TEXT} announce /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  block: {
    alignSelf: 'stretch',
    gap: Spacing.two,
  },
});
