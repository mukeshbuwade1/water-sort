// https://docs.expo.dev/guides/using-eslint/
const eslintComments = require('@eslint-community/eslint-plugin-eslint-comments/configs');
const { defineConfig, globalIgnores } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');
const prettierRecommended = require('eslint-plugin-prettier/recommended');
const promise = require('eslint-plugin-promise');
const reactNative = require('eslint-plugin-react-native');
const sonarjs = require('eslint-plugin-sonarjs');

const TS_FILES = ['**/*.ts', '**/*.tsx'];
const JS_FILES = ['**/*.js', '**/*.jsx', '**/*.mjs', '**/*.cjs'];

const UNUSED_VARS_OPTIONS = {
  vars: 'all',
  args: 'after-used',
  ignoreRestSiblings: true,
  caughtErrors: 'all',
  argsIgnorePattern: '^_',
  varsIgnorePattern: '^_',
  caughtErrorsIgnorePattern: '^_',
  destructuredArrayIgnorePattern: '^_',
};

// Wrapper components may forward props to these primitives; spreading into our own components is banned.
const SPREAD_ALLOWED = [
  'View',
  'Text',
  'TextInput',
  'Pressable',
  'ScrollView',
  'FlatList',
  'Image',
  'Animated.View',
  'Animated.Text',
  'Link',
];

module.exports = defineConfig([
  globalIgnores([
    'dist/',
    'dist-update/',
    'web-build/',
    '.expo/',
    // Claude Code tooling (software factory scripts) and its git-ignored run state
    '.claude/',
    '.factory/',
  ]),
  expoConfig,
  eslintComments.recommended,
  promise.configs['flat/recommended'],

  {
    linterOptions: { reportUnusedDisableDirectives: 'error' },
    plugins: { 'react-native': reactNative, sonarjs },
    rules: {
      // ---- No unused code
      'no-unused-vars': ['error', UNUSED_VARS_OPTIONS],
      'no-unused-expressions': ['error', { allowShortCircuit: true, enforceForJSX: true }],
      'no-useless-return': 'error',
      'no-useless-concat': 'error',
      'no-useless-rename': 'error',
      'no-useless-computed-key': 'error',
      'no-lone-blocks': 'error',
      'react/no-unused-prop-types': 'error',
      'react/no-unused-class-component-methods': 'error',
      'react/jsx-no-useless-fragment': ['error', { allowExpressions: true }],
      'react-native/no-unused-styles': 'error',

      // ---- No unnecessary comments
      'sonarjs/no-commented-code': 'error',
      'no-warning-comments': [
        'error',
        { terms: ['todo', 'fixme', 'xxx', 'hack'], location: 'start' },
      ],
      '@eslint-community/eslint-comments/no-unlimited-disable': 'error',
      '@eslint-community/eslint-comments/require-description': [
        'error',
        { ignore: ['eslint-enable'] },
      ],

      // ---- Small, readable files and functions
      'max-lines': ['error', { max: 300, skipBlankLines: true, skipComments: true }],
      'max-lines-per-function': [
        'error',
        { max: 120, skipBlankLines: true, skipComments: true, IIFEs: true },
      ],
      complexity: ['error', 12],
      'sonarjs/cognitive-complexity': ['error', 15],
      'max-depth': ['error', 4],
      'max-params': ['error', 4],
      'max-nested-callbacks': ['error', 3],
      'no-nested-ternary': 'error',
      'no-else-return': ['error', { allowElseIf: false }],
      'no-lonely-if': 'error',

      // ---- General correctness and consistency
      eqeqeq: ['error', 'always', { null: 'ignore' }],
      'prefer-const': 'error',
      'prefer-template': 'error',
      'object-shorthand': ['error', 'always'],
      'no-param-reassign': ['error', { props: false }],
      'no-console': ['error', { allow: ['warn', 'error'] }],
      'no-debugger': 'error',
      'no-alert': 'error',
      'import/no-duplicates': 'error',
      'import/newline-after-import': 'error',
      'import/no-cycle': 'error',
      'import/order': [
        'error',
        {
          groups: ['builtin', 'external', 'internal', 'parent', 'sibling', 'index'],
          pathGroups: [{ pattern: '@/**', group: 'internal' }],
          'newlines-between': 'always',
          alphabetize: { order: 'asc', caseInsensitive: true },
        },
      ],

      // ---- From "ESLint rules that made me a better React developer"
      // Security
      'react/no-danger': 'error',
      'react/jsx-no-target-blank': 'error',
      'react/jsx-no-script-url': 'error',
      // Maintainability
      'prefer-spread': 'error',
      'react/destructuring-assignment': ['error', 'always'],
      'react/jsx-props-no-spreading': [
        'error',
        { explicitSpread: 'ignore', exceptions: SPREAD_ALLOWED },
      ],
      // Clean code (default-props-match-prop-types and sort-prop-types are PropTypes-only; TypeScript replaces them).
      // jsx-curly-newline is a formatting rule, so Prettier handles it.
      'react-hooks/exhaustive-deps': 'error',
      'react/no-unknown-property': 'error',
      'react/jsx-curly-brace-presence': [
        'error',
        { props: 'never', children: 'never', propElementValues: 'always' },
      ],
      'promise/always-return': 'error',
      // Performance
      'react/no-array-index-key': 'error',
      'react/jsx-key': ['error', { checkFragmentShorthand: true, warnOnDuplicates: true }],
      'react/jsx-no-constructed-context-values': 'error',

      // ---- React and React Native extras
      'react/jsx-no-leaked-render': ['error', { validStrategies: ['ternary', 'coerce'] }],
      'react/no-unstable-nested-components': 'error',
      'react/no-object-type-as-default-prop': 'error',
      'react/self-closing-comp': 'error',
      'react/jsx-boolean-value': ['error', 'never'],
      'react/jsx-pascal-case': 'error',
      'react/hook-use-state': 'error',
      'react/function-component-definition': [
        'error',
        { namedComponents: 'function-declaration', unnamedComponents: 'arrow-function' },
      ],
      'react-native/no-inline-styles': 'error',
      'react-native/no-color-literals': 'error',
      'react-native/no-single-element-style-arrays': 'error',
      // Components that render their children inside a <Text>
      'react-native/no-raw-text': ['error', { skip: ['GameText'] }],

      // ---- Navigation
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: 'expo-router',
              importNames: ['router'],
              message:
                'Call useRouter() from expo-router inside the component instead. The global router is left unbound after Android recreates the activity, and it then throws "The imperative router is unavailable before the first render has finished."',
            },
          ],
        },
      ],
    },
  },

  {
    files: TS_FILES,
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: __dirname },
    },
    rules: {
      'no-unused-vars': 'off',
      '@typescript-eslint/no-unused-vars': ['error', UNUSED_VARS_OPTIONS],
      'no-shadow': 'off',
      '@typescript-eslint/no-shadow': 'error',
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-non-null-assertion': 'error',
      '@typescript-eslint/consistent-type-imports': ['error', { fixStyle: 'inline-type-imports' }],
      '@typescript-eslint/ban-ts-comment': [
        'error',
        { 'ts-expect-error': 'allow-with-description', 'ts-ignore': true, 'ts-nocheck': true },
      ],
      // Async safety (needs type information)
      '@typescript-eslint/no-floating-promises': 'error',
      '@typescript-eslint/no-misused-promises': 'error',
      '@typescript-eslint/await-thenable': 'error',
    },
  },

  {
    // Screens built on the shared game kit make their styles from its theme inside a function
    // (useThemedStyles), which this rule cannot follow. Once every screen is on the kit, turn it
    // off everywhere, as the kit's own lint config does.
    files: [
      'src/kit/**',
      'src/components/me/**',
      'src/components/settings/**',
      'src/components/prompts/**',
      'src/components/home/**',
      'src/components/shop/**',
      'src/components/daily-reward/**',
      'src/components/play/**',
      'src/components/game/completed-*.tsx',
      'src/components/game/failed-overlay.tsx',
      'src/components/game/first-level-hint.tsx',
      'src/components/game/helper-bar.tsx',
      'src/components/game/no-moves-panel.tsx',
      'src/components/game/result-overlay-parts.tsx',
      'src/components/game/streak-saver-row.tsx',
      'src/components/game/streak-bonus-line.tsx',
      'src/components/game/win-stars.tsx',
    ],
    rules: {
      'react-native/no-unused-styles': 'off',
    },
  },

  {
    // Node scripts and config files run outside the app
    files: [...JS_FILES.map((p) => `scripts/${p}`), '*.config.js'],
    rules: {
      'no-console': 'off',
      'max-lines-per-function': 'off',
    },
  },

  {
    // Plain JavaScript tests (the website's in __tests__/web, and the config plugins') run in Jest
    files: ['__tests__/**/*.js'],
    languageOptions: {
      globals: {
        describe: 'readonly',
        it: 'readonly',
        expect: 'readonly',
        beforeEach: 'readonly',
        afterEach: 'readonly',
        jest: 'readonly',
        __dirname: 'readonly',
      },
    },
  },

  // Must stay last: reports Prettier formatting as lint errors and turns off rules that conflict with it
  prettierRecommended,
]);
