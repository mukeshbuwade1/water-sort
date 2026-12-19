import { assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import firebase from 'firebase/compat/app';
import 'firebase/compat/firestore';

import { type Db, serverTimestamp, setupRulesTestEnvironment } from './rules-env';

/**
 * Website rules (web/): feedback and bug reports, screenshots, guest deletion requests and the
 * one-send-per-minute stamp. Documents mirror web/assets/js/reports.js.
 */

type Doc = Record<string, unknown>;
type Provider = 'anonymous' | 'google.com' | 'password';

const getEnv = setupRulesTestEnvironment();

function visitor(uid: string, provider: Provider = 'anonymous'): Db {
  return getEnv()
    .authenticatedContext(uid, { firebase: { sign_in_provider: provider } })
    .firestore();
}

function feedback(uid: string, overrides: Doc = {}): Doc {
  return {
    type: 'feedback',
    category: 'idea',
    message: 'Please add more bottle colours.',
    email: null,
    rating: 5,
    uid,
    signInProvider: 'anonymous',
    playerId: 'Abc123Def456Ghi789Jkl012Mno3',
    playerIdVerified: false,
    app: {
      appVersion: '1.0.0',
      device: 'Pixel 8',
      network: 'wifi',
      pid: 'Abc123Def456Ghi789Jkl012Mno3',
    },
    browser: {
      userAgent: 'Mozilla/5.0',
      language: 'en-GB',
      screen: '412x915',
      timeZone: 'Europe/London',
    },
    hasScreenshot: false,
    createdAt: serverTimestamp(),
    ...overrides,
  };
}

function bug(uid: string, overrides: Doc = {}): Doc {
  return feedback(uid, { type: 'bug', category: 'gameplay', rating: null, ...overrides });
}

function screenshot(uid: string, overrides: Doc = {}): Doc {
  return {
    uid,
    playerId: 'Abc123Def456Ghi789Jkl012Mno3',
    mimeType: 'image/webp',
    data: 'UklGRg==',
    width: 720,
    height: 1600,
    createdAt: serverTimestamp(),
    ...overrides,
  };
}

function deletionRequest(uid: string, overrides: Doc = {}): Doc {
  return {
    playerId: 'Abc123Def456Ghi789Jkl012Mno3',
    email: null,
    reason: null,
    uid,
    app: {},
    browser: { language: 'en' },
    createdAt: serverTimestamp(),
    ...overrides,
  };
}

/** Sends like the website: the rate-limit stamp plus the documents, in one batch. */
function send(db: Db, uid: string, docs: [string, Doc][], stamp = true): Promise<void> {
  const batch = db.batch();
  if (stamp) {
    batch.set(db.doc(`rateLimits/${uid}`), { lastSubmitAt: serverTimestamp() });
  }
  for (const [path, data] of docs) {
    batch.set(db.doc(path), data);
  }
  return batch.commit();
}

async function seed(path: string, data: Doc): Promise<void> {
  await getEnv().withSecurityRulesDisabled(async (context) => {
    await context.firestore().doc(path).set(data);
  });
}

function secondsAgo(seconds: number): firebase.firestore.Timestamp {
  return firebase.firestore.Timestamp.fromMillis(Date.now() - seconds * 1000);
}

describe('reports: sending', () => {
  it('W1: an anonymous visitor sends feedback', async () => {
    await assertSucceeds(send(visitor('anna'), 'anna', [['reports/r1', feedback('anna')]]));
  });

  it('W2: a bug report with a screenshot, in one batch', async () => {
    const docs: [string, Doc][] = [
      ['reports/r1', bug('anna', { hasScreenshot: true })],
      ['reportScreenshots/r1', screenshot('anna')],
    ];
    await assertSucceeds(send(visitor('anna'), 'anna', docs));
  });

  it('W3: a Google visitor sends with their verified uid as playerId', async () => {
    const doc = feedback('gina', {
      signInProvider: 'google.com',
      playerId: 'gina',
      playerIdVerified: true,
    });
    await assertSucceeds(send(visitor('gina', 'google.com'), 'gina', [['reports/r1', doc]]));
  });

  it('W4: fails without the rate-limit stamp', async () => {
    await assertFails(send(visitor('anna'), 'anna', [['reports/r1', feedback('anna')]], false));
  });

  it('W5: fails within a minute of the last send', async () => {
    await seed('rateLimits/anna', { lastSubmitAt: secondsAgo(20) });
    await assertFails(send(visitor('anna'), 'anna', [['reports/r2', feedback('anna')]]));
  });

  it('W6: works again after a minute', async () => {
    await seed('rateLimits/anna', { lastSubmitAt: secondsAgo(61) });
    await assertSucceeds(send(visitor('anna'), 'anna', [['reports/r2', feedback('anna')]]));
  });

  it('W7: fails without signing in', async () => {
    const db = getEnv().unauthenticatedContext().firestore();
    await assertFails(db.doc('reports/r1').set(feedback('anna')));
  });

  it('W8: fails for other sign-in methods', async () => {
    await assertFails(
      send(visitor('pat', 'password'), 'pat', [
        ['reports/r1', feedback('pat', { signInProvider: 'password' })],
      ]),
    );
  });

  it.each<[string, Doc]>([
    ['another uid', { uid: 'bob' }],
    ['an extra field', { status: 'new' }],
    ['a short message', { message: 'too short' }],
    ['a long message', { message: 'x'.repeat(2001) }],
    ['an unknown category', { category: 'crash' }],
    ['a rating of 6', { rating: 6 }],
    ['a rating of 2.5', { rating: 2.5 }],
    ['a bad email', { email: 'not-an-email' }],
    ['a provider it did not use', { signInProvider: 'google.com' }],
    ['a verified playerId without Google', { playerIdVerified: true }],
    ['an unknown app detail', { app: { secret: 'x' } }],
    ['a long app detail', { app: { device: 'x'.repeat(101) } }],
    ['an unknown browser detail', { browser: { cookies: 'x' } }],
    ['a client createdAt', { createdAt: 1000 }],
    ['hasScreenshot without a screenshot', { hasScreenshot: true }],
  ])('W9: rejects feedback with %s', async (_label, overrides) => {
    await assertFails(send(visitor('anna'), 'anna', [['reports/r1', feedback('anna', overrides)]]));
  });

  it('W10: a bug report cannot carry a rating', async () => {
    await assertFails(send(visitor('anna'), 'anna', [['reports/r1', bug('anna', { rating: 3 })]]));
  });

  it("W11: a Google visitor cannot claim someone else's playerId as verified", async () => {
    const doc = feedback('gina', {
      signInProvider: 'google.com',
      playerId: 'bob',
      playerIdVerified: true,
    });
    await assertFails(send(visitor('gina', 'google.com'), 'gina', [['reports/r1', doc]]));
  });
});

describe('reportScreenshots', () => {
  it.each<[string, Doc]>([
    ['an image over 700000 characters', { data: 'a'.repeat(700001) }],
    ['a PNG', { mimeType: 'image/png' }],
    ['a width over 4096', { width: 5000 }],
    ['another uid', { uid: 'bob' }],
    ['a different playerId from its report', { playerId: 'someoneElse123' }],
  ])('W12: rejects a screenshot with %s', async (_label, overrides) => {
    const docs: [string, Doc][] = [
      ['reports/r1', bug('anna', { hasScreenshot: true })],
      ['reportScreenshots/r1', screenshot('anna', overrides)],
    ];
    await assertFails(send(visitor('anna'), 'anna', docs));
  });

  it('W13: a feedback report cannot have a screenshot', async () => {
    const docs: [string, Doc][] = [
      ['reports/r1', feedback('anna', { hasScreenshot: true })],
      ['reportScreenshots/r1', screenshot('anna')],
    ];
    await assertFails(send(visitor('anna'), 'anna', docs));
  });

  it('W14: a screenshot cannot be added to an existing report', async () => {
    await seed('reports/r1', bug('anna', { hasScreenshot: false, createdAt: secondsAgo(5) }));
    await assertFails(visitor('anna').doc('reportScreenshots/r1').set(screenshot('anna')));
  });
});

describe('reports: reading and deleting', () => {
  beforeEach(async () => {
    await seed('reports/mine', feedback('anna', { createdAt: secondsAgo(5) }));
    await seed(
      'reports/aboutMe',
      feedback('stranger', { playerId: 'anna', createdAt: secondsAgo(5) }),
    );
    await seed('reports/theirs', feedback('bob', { playerId: 'bob', createdAt: secondsAgo(5) }));
  });

  it('W15: nobody can get a report by id', async () => {
    await assertFails(visitor('bob').doc('reports/mine').get());
  });

  it('W16: nobody can list all reports', async () => {
    await assertFails(visitor('anna').collection('reports').get());
  });

  it('W17: a visitor lists the reports they sent, but not the ones only naming them', async () => {
    await assertSucceeds(visitor('anna').collection('reports').where('uid', '==', 'anna').get());
    await assertFails(
      visitor('anna', 'google.com').collection('reports').where('playerId', '==', 'anna').get(),
    );
  });

  it("W18: a visitor cannot list someone else's reports", async () => {
    await assertFails(visitor('anna').collection('reports').where('uid', '==', 'bob').get());
  });

  it('W19: the sender deletes their reports; others cannot, even the player they name', async () => {
    await assertSucceeds(visitor('anna').doc('reports/mine').delete());
    await assertFails(visitor('anna', 'google.com').doc('reports/aboutMe').delete());
    await assertFails(visitor('anna').doc('reports/theirs').delete());
  });

  it("W27: a crafted #pid= link does not expose the victim's report or screenshot", async () => {
    // Mallory sends the victim a link carrying her own uid; the victim's report names her.
    await seed(
      'reports/victims',
      bug('victim', { playerId: 'mallory', hasScreenshot: true, createdAt: secondsAgo(5) }),
    );
    await seed(
      'reportScreenshots/victims',
      screenshot('victim', { playerId: 'mallory', createdAt: secondsAgo(5) }),
    );
    const mallory = visitor('mallory');
    await assertFails(mallory.collection('reports').where('playerId', '==', 'mallory').get());
    await assertFails(
      mallory.collection('reportScreenshots').where('playerId', '==', 'mallory').get(),
    );
    await assertFails(mallory.doc('reports/victims').delete());
    await assertSucceeds(
      visitor('victim').collection('reportScreenshots').where('uid', '==', 'victim').get(),
    );
  });

  it('W20: nobody can edit a report', async () => {
    await assertFails(
      visitor('anna').doc('reports/mine').update({ message: 'Changed my mind entirely.' }),
    );
  });
});

describe('deletionRequests', () => {
  it('W21: a visitor sends a deletion request', async () => {
    await assertSucceeds(
      send(visitor('anna'), 'anna', [['deletionRequests/d1', deletionRequest('anna')]]),
    );
  });

  it.each<[string, Doc]>([
    ['a short player ID', { playerId: 'abc' }],
    ['a player ID with symbols', { playerId: 'abc/def/ghi/jkl' }],
    ['a long reason', { reason: 'x'.repeat(501) }],
    ['another uid', { uid: 'bob' }],
  ])('W22: rejects a request with %s', async (_label, overrides) => {
    await assertFails(
      send(visitor('anna'), 'anna', [['deletionRequests/d1', deletionRequest('anna', overrides)]]),
    );
  });

  it('W23: nobody can read deletion requests', async () => {
    await seed('deletionRequests/d1', deletionRequest('anna', { createdAt: secondsAgo(5) }));
    await assertFails(visitor('anna').doc('deletionRequests/d1').get());
    await assertFails(
      visitor('anna').collection('deletionRequests').where('uid', '==', 'anna').get(),
    );
  });
});

describe('rateLimits', () => {
  it('W24: a visitor cannot stamp someone else', async () => {
    await assertFails(
      visitor('anna').doc('rateLimits/bob').set({ lastSubmitAt: serverTimestamp() }),
    );
  });

  it('W25: the stamp must be the server time, with no other fields', async () => {
    await assertFails(
      visitor('anna')
        .doc('rateLimits/anna')
        .set({ lastSubmitAt: secondsAgo(120) }),
    );
    await assertFails(
      visitor('anna').doc('rateLimits/anna').set({ lastSubmitAt: serverTimestamp(), extra: 1 }),
    );
  });

  it('W26: the owner deletes their stamp once the minute is over; others cannot', async () => {
    await seed('rateLimits/anna', { lastSubmitAt: secondsAgo(61) });
    await assertFails(visitor('bob').doc('rateLimits/anna').delete());
    await assertSucceeds(visitor('anna').doc('rateLimits/anna').delete());
  });

  it('W28: deleting the stamp within the minute fails, so a resend cannot skip the wait', async () => {
    await seed('rateLimits/anna', { lastSubmitAt: secondsAgo(5) });
    await assertFails(visitor('anna').doc('rateLimits/anna').delete());
    await assertFails(send(visitor('anna'), 'anna', [['reports/again', feedback('anna')]]));
  });
});
