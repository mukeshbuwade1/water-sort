import { useEffect, useState } from 'react';
import { Platform, StyleSheet, useWindowDimensions, View } from 'react-native';

import { clearAccountNotice } from '@/account';
import { showPrivacyOptions, useIsPrivacyOptionsRequired } from '@/ads';
import { logEvent, settingValueParam } from '@/analytics';
import { SettingsAccountSection } from '@/components/account/settings-account-section';
import { GamePanel } from '@/components/ui/game-panel';
import { GameText } from '@/components/ui/game-text';
import { PillButton } from '@/components/ui/pill-button';
import { type IconName, RoundIconButton } from '@/components/ui/round-icon-button';
import { WebsiteLinks } from '@/components/website/website-links';
import { Layout, Spacing } from '@/constants/theme';
import { usePlayerSettings } from '@/hooks/use-player';
import { toggleSetting } from '@/player/actions';
import { type SettingKey } from '@/player/types';

type SettingsPanelProps = {
  visible: boolean;
  onClose: () => void;
  /** Shows HOME under the switches (the game screen). Home passes neither action. */
  onHome?: () => void;
  /** With `onHome`, also shows REPLAY (once the level has loaded). */
  onReplay?: () => void;
};

type ToggleDefinition = {
  key: SettingKey;
  /** Read by screen readers as the switch's name. */
  label: string;
  /** Shown under the button. */
  caption: string;
  onIcon: IconName;
  offIcon: IconName;
};

const TOGGLES = [
  { key: 'sound', label: 'Sound', caption: 'SOUND', onIcon: 'volume-high', offIcon: 'volume-off' },
  { key: 'music', label: 'Music', caption: 'MUSIC', onIcon: 'music', offIcon: 'music-off' },
  {
    key: 'vibration',
    label: 'Vibration',
    caption: 'VIBRATION',
    onIcon: 'vibrate',
    offIcon: 'vibrate-off',
  },
] as const satisfies readonly ToggleDefinition[];

const CAPTION_MIN_FONT_SCALE = 0.7;

/**
 * The Settings GamePanel: Sound, Music and Vibration switches. Each change is stored at once, and
 * Sound and Music take effect at once. Off is shown by the red disc, the "-off" icon and the OFF
 * badge together, never by colour alone. On the game screen, HOME and (once the level has loaded)
 * REPLAY stack under the switches, each the full card width, since two pills do not fit side by
 * side on a small phone. On Android, the account row (SIGN IN WITH GOOGLE, or the signed-in line)
 * and RATE US follow. PRIVACY OPTIONS follows, only when Google's UMP requires it, and the website
 * links (feedback, bug report, privacy policy, terms) come last. The content scrolls when it is
 * taller than the screen.
 */
export function SettingsPanel({ visible, onClose, onHome, onReplay }: SettingsPanelProps) {
  const settings = usePlayerSettings();
  const isPrivacyOptionsRequired = useIsPrivacyOptionsRequired();

  // A notice from an earlier visit (such as a failed sign-in) does not show again.
  useEffect(() => {
    if (visible) {
      clearAccountNotice();
    }
  }, [visible]);

  return (
    <GamePanel visible={visible} title="SETTINGS" scrollable onClose={onClose}>
      <View style={styles.row}>
        {TOGGLES.map((toggle) => (
          <SettingToggle key={toggle.key} toggle={toggle} isOn={settings[toggle.key]} />
        ))}
      </View>
      {onHome === undefined ? null : (
        <View style={styles.actions}>
          <PillButton
            size="md"
            variant="violet"
            icon="home-variant"
            label="HOME"
            accessibilityLabel="Home"
            onPress={onHome}
          />
          {onReplay === undefined ? null : (
            <PillButton
              size="md"
              variant="green"
              icon="restart"
              label="REPLAY"
              accessibilityLabel="Replay level"
              onPress={onReplay}
            />
          )}
        </View>
      )}
      {Platform.OS === 'android' ? <SettingsAccountSection /> : null}
      {isPrivacyOptionsRequired ? <PrivacyOptionsButton /> : null}
      <WebsiteLinks screen="settings" />
    </GamePanel>
  );
}

/**
 * Opens Google's privacy options form over the panel. Disabled from the press until the form's
 * call settles; the icon shows only from the compact breakpoint, where the label has room for it.
 */
function PrivacyOptionsButton() {
  const [isOpening, setIsOpening] = useState(false);
  const { width } = useWindowDimensions();

  function openPrivacyOptions() {
    setIsOpening(true);
    // showPrivacyOptions never rejects; the catch only satisfies the promise rules.
    showPrivacyOptions()
      .finally(() => setIsOpening(false))
      .catch(() => undefined);
  }

  return (
    <View style={styles.actions}>
      <PillButton
        size="md"
        variant="violet"
        icon={width >= Layout.compactBreakpoint ? 'shield-account' : undefined}
        label="PRIVACY OPTIONS"
        accessibilityLabel="Privacy options"
        disabled={isOpening}
        onPress={openPrivacyOptions}
      />
    </View>
  );
}

function SettingToggle({ toggle, isOn }: { toggle: ToggleDefinition; isOn: boolean }) {
  function toggleAndLog() {
    const isNowOn = toggleSetting(toggle.key);
    logEvent('setting_changed', { key: toggle.key, value: settingValueParam(isNowOn) });
  }

  return (
    <View style={styles.column}>
      <RoundIconButton
        size="lg"
        checked={isOn}
        accessibilityLabel={toggle.label}
        variant={isOn ? 'violet' : 'red'}
        badge={isOn ? 'ON' : 'OFF'}
        icon={isOn ? toggle.onIcon : toggle.offIcon}
        onPress={toggleAndLog}
      />
      {/* The switch already announces its name, so the caption is hidden from screen readers. */}
      <GameText
        variant="label"
        tone="dark"
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={CAPTION_MIN_FONT_SCALE}
        aria-hidden>
        {toggle.caption}
      </GameText>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignSelf: 'stretch',
    justifyContent: 'space-between',
    // At 320pt the card leaves about 72pt per column, just short of "VIBRATION" at label size on
    // web (where it cannot shrink to fit), so the row reaches halfway into the card's padding.
    marginHorizontal: -Spacing.two,
  },
  column: {
    flex: 1,
    alignItems: 'center',
    gap: Spacing.one,
  },
  actions: {
    alignSelf: 'stretch',
    gap: Spacing.two,
  },
});
