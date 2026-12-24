import { deleteApp } from 'firebase/app';
import {
  getAdditionalUserInfo,
  GoogleAuthProvider,
  signInAnonymously,
  signInWithCredential,
} from 'firebase/auth';

import { deleteWebsiteData } from '../../src/account/website-data';
import { applyCloudCopy } from '../../src/cloud-save/apply-cloud-copy';
import {
  deleteCloudDocument,
  readCloudDocument,
  writeCloudDocument,
} from '../../src/cloud-save/cloud-document';
import { mergePlayerData } from '../../src/cloud-save/merge';
import { readCloudPlayerData } from '../../src/cloud-save/validate';
import {
  checkCurrentUser,
  deleteCurrentUser,
  linkGoogle,
  signOutCurrentUser,
} from '../../src/firebase/google-account';
import { type PlayerData } from '../../src/player/types';

import {
  connectOtherAuth,
  documentExists,
  fakeGoogleIdToken,
  newGoogleAccount,
  seedDocument,
  setupAccountEmulators,
} from './account-env';

/** AC-52: the real account calls against the Auth and Firestore emulators. */

const getServices = setupAccountEmulators();

/** The account's cloud copy: changed later than LOCAL, with its own pop-up counters and rewards. */
const ACCOUNT_DOC: PlayerData = {
  schemaVersion: 4,
  displayName: 'Account Name',
  coins: 900,
  currentLevel: 8,
  bestStars: { '1': 1, '2': 3, '3': 2 },
  lives: 4,
  livesUpdatedAt: 3000,
  settings: { sound: false, music: false, vibration: true },
  noAds: true,
  piggyCoins: 50,
  prompts: {
    wins: 30,
    signInShown: 2,
    signInLastLevel: 15,
    rateShown: 1,
    rateDueWin: 28,
    rateDone: true,
  },
  rewards: {
    dailyNextDay: 2,
    dailyLastClaimDate: '2026-12-04',
    winStreak: 1,
    bestWinStreak: 8,
    chestLevel: 0,
  },
  freeUndosUsed: 2,
  createdAt: 500,
  updatedAt: 6000,
};

/** This phone's copy, played as a guest before signing in. */
const LOCAL: PlayerData = {
  ...ACCOUNT_DOC,
  displayName: 'Phone Name',
  coins: 100,
  currentLevel: 5,
  bestStars: { '1': 3, '4': 2 },
  noAds: false,
  prompts: {
    wins: 12,
    signInShown: 3,
    signInLastLevel: 25,
    rateShown: 0,
    rateDueWin: 15,
    rateDone: false,
  },
  rewards: {
    dailyNextDay: 5,
    dailyLastClaimDate: '2026-12-05',
    winStreak: 3,
    bestWinStreak: 3,
    chestLevel: 0,
  },
  createdAt: 1000,
  updatedAt: 5000,
};

describe('linking and switching (AC-52 cases 1 and 2)', () => {
  it('linking an anonymous user keeps its uid and adds the Google provider', async () => {
    const { auth } = getServices();
    const { sub, email } = newGoogleAccount();
    const guest = await signInAnonymously(auth);
    await expect(linkGoogle(auth, fakeGoogleIdToken(sub, email))).resolves.toBe('linked');
    const user = auth.currentUser;
    expect(user?.uid).toBe(guest.user.uid);
    expect(user?.isAnonymous).toBe(false);
    expect(user?.providerData.map((info) => info.providerId)).toContain('google.com');
  });

  it('a second guest linking the same account switches to it and merges its cloud copy', async () => {
    const { auth, db } = getServices();
    const { sub, email } = newGoogleAccount();
    const token = fakeGoogleIdToken(sub, email);
    const first = await signInAnonymously(auth);
    await linkGoogle(auth, token);
    await writeCloudDocument(db, first.user.uid, ACCOUNT_DOC);
    await signOutCurrentUser(auth);

    const second = await signInAnonymously(auth);
    expect(second.user.uid).not.toBe(first.user.uid);
    await expect(linkGoogle(auth, token)).resolves.toBe('switched');
    expect(auth.currentUser?.uid).toBe(first.user.uid);

    const raw = await readCloudDocument(db, first.user.uid);
    let local = LOCAL;
    const result = applyCloudCopy(
      (recipe) => {
        const next = recipe(local, 7000);
        const changed = next !== local;
        local = next;
        return changed;
      },
      raw,
      'accountSwitch',
    );
    expect(result).toMatchObject({ status: 'ok', ignoredFields: [] });
    const cloud = readCloudPlayerData(raw, LOCAL, 7000);
    if (cloud.status !== 'ok') {
      throw new Error('expected an ok read');
    }
    expect(local).toEqual(mergePlayerData(LOCAL, cloud.data, 'accountSwitch'));
    // M9: the account's 900 coins, less the 100 the guest spent of the 200 it started with.
    expect(local).toMatchObject({
      coins: 800,
      currentLevel: 8,
      noAds: true,
      displayName: 'Account Name',
    });
    expect(local.prompts).toEqual({
      wins: 30,
      signInShown: 3,
      signInLastLevel: 15,
      rateShown: 1,
      rateDueWin: 28,
      rateDone: true,
    });
    // M10: the account's copy is newer, so its daily pair and streak win; the best streak and the
    // paid chest level take the larger value.
    expect(local.rewards).toEqual({
      dailyNextDay: 2,
      dailyLastClaimDate: '2026-12-04',
      winStreak: 1,
      bestWinStreak: 8,
      chestLevel: 0,
    });
  });
});

describe('deleting and signing out (AC-52 cases 3 and 4)', () => {
  it('the owner deletes the cloud copy, then the user; neither exists afterwards', async () => {
    const { auth, db } = getServices();
    const { sub, email } = newGoogleAccount();
    const token = fakeGoogleIdToken(sub, email);
    const guest = await signInAnonymously(auth);
    await linkGoogle(auth, token);
    const { uid } = guest.user;
    await writeCloudDocument(db, uid, LOCAL);
    await expect(readCloudDocument(db, uid)).resolves.not.toBeNull();

    await deleteCloudDocument(db, uid);
    await expect(readCloudDocument(db, uid)).resolves.toBeNull();
    await deleteCurrentUser(auth);
    expect(auth.currentUser).toBeNull();

    const again = await signInWithCredential(auth, GoogleAuthProvider.credential(token));
    expect(again.user.uid).not.toBe(uid);
    expect(getAdditionalUserInfo(again)?.isNewUser).toBe(true);
  });

  it('signOut leaves no current user', async () => {
    const { auth } = getServices();
    const { sub, email } = newGoogleAccount();
    await signInAnonymously(auth);
    await linkGoogle(auth, fakeGoogleIdToken(sub, email));
    await signOutCurrentUser(auth);
    expect(auth.currentUser).toBeNull();
  });
});

describe("deleting the account's website data (in-app DELETE ACCOUNT)", () => {
  async function signedInPlayer(): Promise<string> {
    const { auth } = getServices();
    const { sub, email } = newGoogleAccount();
    const guest = await signInAnonymously(auth);
    await linkGoogle(auth, fakeGoogleIdToken(sub, email));
    return guest.user.uid;
  }

  it("deletes the player's reports, screenshots and old stamp, records the deletion, and leaves others' reports", async () => {
    const uid = await signedInPlayer();
    await seedDocument(`reports/${uid}-own`, {
      uid,
      playerId: uid,
      playerIdVerified: true,
      hasScreenshot: true,
    });
    await seedDocument(`reportScreenshots/${uid}-own`, { uid, playerId: uid });
    await seedDocument(`reports/${uid}-plain`, {
      uid,
      playerId: uid,
      playerIdVerified: true,
      hasScreenshot: false,
    });
    // A screenshot whose report an earlier, unfinished delete already removed.
    await seedDocument(`reportScreenshots/${uid}-leftover`, { uid, playerId: uid });
    // Sent from the website by another (anonymous) account, naming this player through a link.
    await seedDocument(`reports/${uid}-named`, {
      uid: 'anotherSender',
      playerId: uid,
      playerIdVerified: false,
    });
    await seedDocument(`rateLimits/${uid}`, { lastSubmitAt: new Date(Date.now() - 120_000) });

    await deleteWebsiteData(getServices().db, uid);

    await expect(documentExists(`reports/${uid}-own`)).resolves.toBe(false);
    await expect(documentExists(`reportScreenshots/${uid}-own`)).resolves.toBe(false);
    await expect(documentExists(`reports/${uid}-plain`)).resolves.toBe(false);
    await expect(documentExists(`reportScreenshots/${uid}-leftover`)).resolves.toBe(false);
    await expect(documentExists(`rateLimits/${uid}`)).resolves.toBe(false);
    await expect(documentExists(`reports/${uid}-named`)).resolves.toBe(true);
    // The owner finds the report that only names this player through this record.
    await expect(documentExists(`deletedAccounts/${uid}`)).resolves.toBe(true);
  });

  it('succeeds with nothing to delete, and leaves a stamp still inside its minute', async () => {
    const uid = await signedInPlayer();
    await expect(deleteWebsiteData(getServices().db, uid)).resolves.toBeUndefined();
    await expect(documentExists(`deletedAccounts/${uid}`)).resolves.toBe(true);

    await seedDocument(`rateLimits/${uid}`, { lastSubmitAt: new Date(Date.now() - 5_000) });
    await expect(deleteWebsiteData(getServices().db, uid)).resolves.toBeUndefined();
    await expect(documentExists(`rateLimits/${uid}`)).resolves.toBe(true);
  });
});

describe('asking whether the user still exists (a delete whose answer was lost)', () => {
  it('is exists for a live user, and gone once the user was deleted from another app', async () => {
    const { auth } = getServices();
    const { sub, email } = newGoogleAccount();
    const token = fakeGoogleIdToken(sub, email);
    await signInAnonymously(auth);
    await linkGoogle(auth, token);
    await expect(checkCurrentUser(auth)).resolves.toBe('exists');

    const other = connectOtherAuth(`other-${sub}`);
    try {
      await signInWithCredential(other.auth, GoogleAuthProvider.credential(token));
      await deleteCurrentUser(other.auth);
    } finally {
      await deleteApp(other.app);
    }
    await expect(checkCurrentUser(auth)).resolves.toBe('gone');
  });

  it('is gone when nobody is signed in', async () => {
    const { auth } = getServices();
    await expect(checkCurrentUser(auth)).resolves.toBe('gone');
  });
});
