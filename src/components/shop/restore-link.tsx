import { Button } from '@mukeshbuwade1/game-ui';

import { type RestoreButtonView } from '@/game-ui/shop-model';

type RestoreLinkProps = {
  view: RestoreButtonView;
  onPress: () => void;
};

/**
 * Restore purchases as the kit's quiet ghost button under the cards: it is rarely needed, so it
 * doesn't compete with the price buttons.
 */
export function RestoreLink({ view, onPress }: RestoreLinkProps) {
  return (
    <Button
      variant="ghost"
      icon="restore"
      label={view.label}
      disabled={view.disabled}
      onPress={onPress}
    />
  );
}
