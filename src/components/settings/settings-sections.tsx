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
import { Pressable, StyleSheet, View } from 'react-native';

import { signInWithGoogle, useAccount } from '@/account';
import { showPrivacyOptions, useIsPrivacyOptionsRequired } from '@/ads';
import { logEvent, settingValueParam } from '@/analytics';
import {
  PLAY_STORE_FAILED_TEXT,
  SIGN_IN_ACCESSIBILITY_LABEL,
  SIGNED_IN_TEXT,
  signInFailureText,
  signInNoteText,
} from '@/game-ui/account-model';
import { useOpenWebsite, WEBSITE_FAILED_TEXT } from '@/hooks/use-open-website';
import { usePlayerSettings } from '@/hooks/use-player';
import { useRateUs } from '@/hooks/use-rate-us';
import { NoteLine } from '@/kit/note-line';
import { toggleSetting } from '@/player/actions';
import { type SettingKey } from '@/player/types';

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

/** Sound, Music and Vibration. Each change is stored with the player at once and logged. */
export function GameSettingsSection() {
  const settings = usePlayerSettings();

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
    </ListSection>
  );
}

/**
 * Android's account rows: Sign in with Google for a guest (a plain row while sign-in is off or
 * busy, with the reason under the list), or the signed-in line, which opens Me to manage the
 * account. Then Rate us.
 */
export function AccountSettingsSection() {
  const styles = useThemedStyles(makeStyles);
  const router = useRouter();
  const account = useAccount();
  const { rate, hasFailed: rateFailed } = useRateUs('settings');
  const canSignIn = account.signIn === 'available' && account.busy === null;
  const isGuest = account.kind !== 'google';
  const note = isGuest ? signInNoteText(account.signIn) : null;
  const failure = signInFailureText(account.notice, 'settings');

  return (
    <View style={styles.block}>
      <ListSection title="Account">
        {isGuest ? (
          <ListRow
            icon="cloud"
            label={account.busy === 'signIn' ? 'Signing in…' : SIGN_IN_ACCESSIBILITY_LABEL}
            onPress={canSignIn ? () => signInWithGoogle('settings') : undefined}
          />
        ) : (
          <ListRow
            icon="check"
            label={SIGNED_IN_TEXT}
            value="Manage"
            onPress={() => router.navigate('/me')}
          />
        )}
        <ListRow icon="star" label="Rate us" onPress={rate} />
      </ListSection>
      {note === null ? null : <NoteLine text={note} />}
      {failure === null ? null : <NoteLine text={failure} announce />}
      {rateFailed ? <NoteLine text={PLAY_STORE_FAILED_TEXT} announce /> : null}
    </View>
  );
}

/**
 * Feedback and bug reports on the website, and Google's privacy options when its consent rules
 * apply. Privacy options can't be pressed again until its form has closed.
 */
export function HelpSettingsSection() {
  const styles = useThemedStyles(makeStyles);
  const { open, hasFailed } = useOpenWebsite('settings');
  const isPrivacyOptionsRequired = useIsPrivacyOptionsRequired();
  const [isOpening, setIsOpening] = useState(false);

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
