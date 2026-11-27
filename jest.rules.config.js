// Jest config for the Firestore security rules tests (`pnpm test:rules`). They talk to the
// Firestore emulator, so `pnpm test` skips them; see docs/firebase.md.
const fs = require('fs');
const path = require('path');

module.exports = {
  // A Node environment with Node export conditions, so `firebase` loads its Node build.
  preset: 'jest-expo/node',
  testMatch: ['<rootDir>/tests/firestore-rules/**/*-test.ts'],
  testTimeout: 30_000,
  // The tests read the rules through this global, so they need no Node types.
  globals: {
    FIRESTORE_RULES: fs.readFileSync(path.join(__dirname, 'firestore.rules'), 'utf8'),
  },
};
