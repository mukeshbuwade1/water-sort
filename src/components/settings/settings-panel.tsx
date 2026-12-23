import { GameSettingsSection } from '@/components/settings/settings-sections';
import { KitPopup } from '@/kit/kit-popup';

type SettingsPanelProps = {
  visible: boolean;
  onClose: () => void;
};

/**
 * The game screen's Settings popup: only the Sound, Music and Vibration switches the Settings
 * screen uses (each change is stored at once). Home is in the top bar and Reset in the helper bar,
 * and everything else is on the Settings screen from Home.
 */
export function SettingsPanel({ visible, onClose }: SettingsPanelProps) {
  return (
    <KitPopup visible={visible} title="Settings" onClose={onClose}>
      <GameSettingsSection />
    </KitPopup>
  );
}
