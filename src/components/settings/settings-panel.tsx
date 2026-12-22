import { Button, ListRow, ListSection } from '@mukeshbuwade1/game-ui';
import { useEffect } from 'react';

import { clearAccountNotice } from '@/account';
import { GameSettingsSection } from '@/components/settings/settings-sections';
import { KitPopup } from '@/kit/kit-popup';

type SettingsPanelProps = {
  visible: boolean;
  onClose: () => void;
  onHome: () => void;
  /** Shows Replay (once the level has loaded). */
  onReplay?: () => void;
  /** Opens the Settings screen over the level, for the account, help and policy links. */
  onMoreSettings: () => void;
};

/**
 * The game screen's Settings popup, short so it never needs to scroll on a phone: the Sound, Music
 * and Vibration switches the Settings screen uses (each change is stored at once), Home and
 * (once the level has loaded) Replay, and a row to the full Settings screen for everything else.
 */
export function SettingsPanel({
  visible,
  onClose,
  onHome,
  onReplay,
  onMoreSettings,
}: SettingsPanelProps) {
  // A notice from an earlier visit (such as a failed sign-in) does not show again.
  useEffect(() => {
    if (visible) {
      clearAccountNotice();
    }
  }, [visible]);

  return (
    <KitPopup visible={visible} title="Settings" onClose={onClose}>
      <GameSettingsSection />
      {onReplay === undefined ? null : (
        <Button label="Replay" icon="restart" variant="secondary" onPress={onReplay} />
      )}
      <Button label="Home" icon="home" variant="secondary" onPress={onHome} />
      <ListSection>
        <ListRow icon="settings" label="All settings" onPress={onMoreSettings} />
      </ListSection>
    </KitPopup>
  );
}
