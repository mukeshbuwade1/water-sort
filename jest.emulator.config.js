// Jest config for the account emulator tests: Google linking, switching, sign-out and account
// deletion against the Auth and Firestore emulators. `pnpm test` skips them; run them with:
//   npx -y firebase-tools@14.27.0 emulators:exec --only auth,firestore --project demo-water-sort "pnpm jest --config jest.emulator.config.js --runInBand"
// See docs/firebase.md, "Google sign-in".
const fs = require('fs');
const path = require('path');

module.exports = {
  // A Node environment with Node export conditions, so `firebase` loads its Node build.
  preset: 'jest-expo/node',
  testMatch: ['<rootDir>/tests/account-emulator/**/*-test.ts'],
  testTimeout: 30_000,
  moduleNameMapper: { '^@/(.*)$': '<rootDir>/src/$1' },
  // The tests load the rules for their own project through this global, so they need no Node types.
  globals: {
    FIRESTORE_RULES: fs.readFileSync(path.join(__dirname, 'firestore.rules'), 'utf8'),
  },
};
