import {
  ListRow,
  ListSection,
  Text,
  ToggleRow,
  useThemedStyles,
  type IconName,
  type Theme,
} from '@mukeshbuwade1/game-ui';
import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';

import { useAccount } from '@/account';
import { ADS_ENABLED, showPrivacyOptions, useIsPrivacyOptionsRequired } from '@/ads';
import { logEvent, settingValueParam } from '@/analytics';
import { HowToPlayPanel } from '@/components/settings/how-to-play-panel';
import { PLAY_STORE_FAILED_TEXT, SIGNED_IN_TEXT } from '@/game-ui/account-model';
import { REMINDERS_SETTING_LABEL } from '@/game-ui/reminders-model';
import { useOpenWebsite, WEBSITE_FAILED_TEXT } from '@/hooks/use-open-website';
import { useNoAds, usePlayerSettings } from '@/hooks/use-player';
import { useRateUs } from '@/hooks/use-rate-us';
import { NoteLine } from '@/kit/note-line';
import { toggleSetting } from '@/player/actions';
import { type SettingKey } from '@/player/types';
import { isRemindersOn, setRemindersWanted, useReminders } from '@/reminders';

const TOGGLES: readonly { key: SettingKey; label: string; icon: IconName }[] = [
  { key: 'sound', label: 'Sound', icon: 'sound' },
  { key: 'music', label: 'Music', icon: 'music' },
  { key: 'vibration', label: 'Vibration', icon: 'vibrate' },
];

const makeStyles = (t: Theme) =>
  StyleSheet.create({
    block: { gap: t.space.sm },
    footer: { alignItems: 'center', gap: t.space.xs, paddingTop: t.space.sm },
    links: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: t.space.lg },
    link: { minHeight: t.size.touchTarget, justifyContent: 'center' },
  });

/**
 * Sound, Music and Vibration, each stored with the player at once and logged; then Reminders on
 * Android, kept on this phone, which is on only while Android allows notifications too.
 */
export function GameSettingsSection() {
  const settings = usePlayerSettings();
  const reminders = useReminders();

  function change(key: SettingKey, value: boolean) {
    if (settings[key] === value) {
      return;
    }
    const isNowOn = toggleSetting(key);
    logEvent('setting_changed', { key, value: settingValueParam(isNowOn) });
  }

  return (
    <ListSection title="Game">
      {TOGGLES.map((toggle) => (
        <ToggleRow
          key={toggle.key}
          icon={toggle.icon}
          label={toggle.label}
          value={settings[toggle.key]}
          onValueChange={(value) => change(toggle.key, value)}
        />
      ))}
      {reminders.isAvailable ? (
        <ToggleRow
          icon="calendar"
          label={REMINDERS_SETTING_LABEL}
          value={isRemindersOn(reminders)}
          onValueChange={(value) => void setRemindersWanted(value)}
        />
      ) : null}
    </ListSection>
  );
}

/**
 * The account rows: Profile, which opens Me; for a Google account, the signed-in line, which opens
 * Me too; Remove ads, which opens the Shop, while the build shows ads and No Ads isn't owned; then
 * Rate us on Android. Players aren't asked to sign in here.
 */
export function AccountSettingsSection() {
  const styles = useThemedStyles(makeStyles);
  const router = useRouter();
  const account = useAccount();
  const noAds = useNoAds();
  const { rate, hasFailed: rateFailed } = useRateUs('settings');

  return (
    <View style={styles.block}>
      <ListSection title="Account">
        <ListRow icon="profile" label="Profile" onPress={() => router.navigate('/me')} />
        {account.kind === 'google' ? (
          <ListRow
            icon="check"
            label={SIGNED_IN_TEXT}
            value="Manage"
            onPress={() => router.navigate('/me')}
          />
        ) : null}
        {ADS_ENABLED && !noAds ? (
          <ListRow icon="noAds" label="Remove ads" onPress={() => router.navigate('/shop')} />
        ) : null}
        {Platform.OS === 'android' ? <ListRow icon="star" label="Rate us" onPress={rate} /> : null}
      </ListSection>
      {rateFailed ? <NoteLine text={PLAY_STORE_FAILED_TEXT} announce /> : null}
    </View>
  );
}

/**
 * How to play, in a popup over Settings; feedback and bug reports on the website; and Google's
 * privacy options when its consent rules apply. Privacy options can't be pressed again until its
 * form has closed.
 */
export function HelpSettingsSection() {
  const styles = useThemedStyles(makeStyles);
  const { open, hasFailed } = useOpenWebsite('settings');
  const isPrivacyOptionsRequired = useIsPrivacyOptionsRequired();
  const [isOpening, setIsOpening] = useState(false);
  const [isHowToPlayOpen, setIsHowToPlayOpen] = useState(false);

  function openPrivacyOptions() {
    setIsOpening(true);
    // showPrivacyOptions never rejects; the catch only satisfies the promise rules.
    showPrivacyOptions()
      .finally(() => setIsOpening(false))
      .catch(() => undefined);
  }

  return (
    <View style={styles.block}>
      <ListSection title="Help">
        <ListRow icon="help" label="How to play" onPress={() => setIsHowToPlayOpen(true)} />
        <ListRow icon="mail" label="Feedback" external onPress={() => open('feedback')} />
        <ListRow icon="bug" label="Report a bug" external onPress={() => open('report-bug')} />
        {isPrivacyOptionsRequired ? (
          <ListRow
            icon="lock"
            label="Privacy options"
            onPress={isOpening ? undefined : openPrivacyOptions}
          />
        ) : null}
      </ListSection>
      {hasFailed ? <NoteLine text={WEBSITE_FAILED_TEXT} announce /> : null}
      <HowToPlayPanel visible={isHowToPlayOpen} onClose={() => setIsHowToPlayOpen(false)} />
    </View>
  );
}

/** The privacy policy (Google Play requires it inside the app), the terms and the version. */
export function SettingsFooter() {
  const styles = useThemedStyles(makeStyles);
  const { open, hasFailed } = useOpenWebsite('settings');
  const version = Constants.expoConfig?.version;

  return (
    <View style={styles.footer}>
      <View style={styles.links}>
        <FooterLink label="Privacy policy" onPress={() => open('privacy')} />
        <FooterLink label="Terms" onPress={() => open('terms')} />
      </View>
      {version === undefined ? null : (
        <Text variant="caption" tone="muted">
          {`Water Sort ${version}`}
        </Text>
      )}
      {hasFailed ? <NoteLine text={WEBSITE_FAILED_TEXT} announce /> : null}
    </View>
  );
}

function FooterLink({ label, onPress }: { label: string; onPress: () => void }) {
  const styles = useThemedStyles(makeStyles);
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={label}
      accessibilityHint="Opens in the browser"
      hitSlop={8}
      onPress={onPress}
      style={styles.link}>
      <Text variant="label" tone="accent">
        {label}
      </Text>
    </Pressable>
  );
}
