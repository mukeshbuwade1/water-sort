import { APP_CHECK_SITE_KEY, FIREBASE_SDK_VERSION } from './config.js';

const SDK_BASE = `https://www.gstatic.com/firebasejs/${FIREBASE_SDK_VERSION}`;
const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1']);
const AUTH_EMULATOR_URL = 'http://127.0.0.1:9099';
const FIRESTORE_EMULATOR = { host: '127.0.0.1', port: 8080 };

/** Errors meaning a sign-in pop-up can't be used in this browser. */
const POPUP_UNAVAILABLE = new Set([
  'auth/popup-blocked',
  'auth/operation-not-supported-in-this-environment',
]);

let servicesPromise = null;

/** True when the page runs from the local Firebase emulators (see docs/web-pages.md). */
export function isLocalPreview() {
  return LOCAL_HOSTS.has(window.location.hostname);
}

/**
 * Firebase Hosting serves the project's web app config at this reserved URL, on the live site and
 * in the Hosting emulator, so no config is stored in this repo.
 */
async function loadConfig() {
  const response = await fetch('/__/firebase/init.json');
  if (!response.ok) {
    throw new Error(`Firebase config is not available (HTTP ${response.status})`);
  }
  const config = await response.json();
  if (isLocalPreview()) {
    // The emulators accept any API key; the demo project has none.
    return config.apiKey ? config : { ...config, apiKey: 'demo-api-key' };
  }
  // Sign in through this site's own /__/auth/handler (Firebase Hosting serves it on every domain
  // of the project), so Google sign-in keeps working where browsers block cross-site storage.
  // Needs this domain's handler in the OAuth client's redirect URIs; see docs/web-pages.md.
  return { ...config, authDomain: window.location.host };
}

async function startAppCheck(app) {
  if (!APP_CHECK_SITE_KEY) {
    return;
  }
  if (isLocalPreview()) {
    // Prints a debug token in the console to register in the Firebase console. Never on the live site.
    self.FIREBASE_APPCHECK_DEBUG_TOKEN = true;
  }
  const { initializeAppCheck, ReCaptchaEnterpriseProvider } = await import(
    `${SDK_BASE}/firebase-app-check.js`
  );
  initializeAppCheck(app, {
    provider: new ReCaptchaEnterpriseProvider(APP_CHECK_SITE_KEY),
    isTokenAutoRefreshEnabled: true,
  });
}

async function startServices() {
  const [appSdk, authSdk, dbSdk, config] = await Promise.all([
    import(`${SDK_BASE}/firebase-app.js`),
    import(`${SDK_BASE}/firebase-auth.js`),
    import(`${SDK_BASE}/firebase-firestore-lite.js`),
    loadConfig(),
  ]);
  const app = appSdk.initializeApp(config);
  // App Check must start before Auth and Firestore send their first request.
  await startAppCheck(app);
  const auth = authSdk.getAuth(app);
  const db = dbSdk.getFirestore(app);
  if (isLocalPreview()) {
    authSdk.connectAuthEmulator(auth, AUTH_EMULATOR_URL, { disableWarnings: true });
    dbSdk.connectFirestoreEmulator(db, FIRESTORE_EMULATOR.host, FIRESTORE_EMULATOR.port);
  }
  return { auth, db, authSdk, dbSdk };
}

/** Loads Firebase once per page. Later calls share the same promise. */
export function getServices() {
  servicesPromise ??= startServices().catch((error) => {
    servicesPromise = null;
    throw error;
  });
  return servicesPromise;
}

/** The signed-in user (anonymous or Google), or null, once the saved session has loaded. */
export async function getCurrentUser() {
  const { auth } = await getServices();
  await auth.authStateReady();
  return auth.currentUser;
}

/**
 * Makes sure the visitor has an account before sending anything: keeps a Google or earlier
 * anonymous session, otherwise signs in anonymously. The rules use it to rate-limit sends.
 */
export async function ensureVisitor() {
  const { auth, authSdk } = await getServices();
  await auth.authStateReady();
  if (auth.currentUser) {
    return auth.currentUser;
  }
  const credential = await authSdk.signInAnonymously(auth);
  return credential.user;
}

/** Opens Google's sign-in pop-up. `isNewUser` is true when no account had this Google account. */
export async function signInWithGoogle() {
  const { auth, authSdk } = await getServices();
  const provider = googleProvider(authSdk);
  try {
    return describeSignIn(authSdk, await authSdk.signInWithPopup(auth, provider));
  } catch (error) {
    if (!POPUP_UNAVAILABLE.has(errorCode(error))) {
      throw error;
    }
    // Pop-ups can't open here (blocked, or an in-app browser): sign in with a full-page redirect.
    await authSdk.signInWithRedirect(auth, provider);
    return null;
  }
}

/**
 * Full-page Google sign-in. The page navigates to Google and back; call finishRedirectSignIn()
 * when it loads again.
 */
export async function signInWithGoogleRedirect() {
  const { auth, authSdk } = await getServices();
  await authSdk.signInWithRedirect(auth, googleProvider(authSdk));
}

/** The sign-in this page load returned from, like signInWithGoogle() resolves, or null. */
export async function finishRedirectSignIn() {
  const { auth, authSdk } = await getServices();
  const result = await authSdk.getRedirectResult(auth);
  return result ? describeSignIn(authSdk, result) : null;
}

function googleProvider(authSdk) {
  const provider = new authSdk.GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  return provider;
}

function describeSignIn(authSdk, result) {
  return {
    user: result.user,
    isNewUser: authSdk.getAdditionalUserInfo(result)?.isNewUser === true,
  };
}

export async function signOutVisitor() {
  const { auth, authSdk } = await getServices();
  await authSdk.signOut(auth);
}

/** Calls `callback(user)` now and whenever the user changes. Resolves to an unsubscribe function. */
export async function watchUser(callback) {
  const { auth, authSdk } = await getServices();
  return authSdk.onAuthStateChanged(auth, callback);
}

export function isGoogleUser(user) {
  return Boolean(user) && !user.isAnonymous;
}

/** A Firebase error's code, such as 'permission-denied' or 'auth/popup-closed-by-user'. */
export function errorCode(error) {
  return error !== null && typeof error === 'object' && typeof error.code === 'string'
    ? error.code
    : '';
}
