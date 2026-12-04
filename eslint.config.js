import js from '@eslint/js';
import ts from 'typescript-eslint';
import svelte from 'eslint-plugin-svelte';
import globals from 'globals';

export default ts.config(
  { ignores: ['dist/', 'dev-dist/', '.claude/'] },
  js.configs.recommended,
  ts.configs.recommended,
  svelte.configs.recommended,
  {
    languageOptions: { globals: globals.browser },
    rules: {
      '@typescript-eslint/no-unused-vars': ['error', { ignoreRestSiblings: true }],
      '@typescript-eslint/no-non-null-assertion': 'error',
    },
  },
  {
    files: ['**/*.svelte', '**/*.svelte.ts'],
    languageOptions: { parserOptions: { parser: ts.parser } },
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: "CallExpression[callee.name='$derived'] > CallExpression.arguments[callee.name='liveQuery']",
          message:
            '$derived(liveQuery(…)) goes stale when a prop changes. Use $derived.by: read the props synchronously, then return liveQuery(…) built from those values.',
        },
        {
          selector: "CallExpression[callee.name='fromStore'] > CallExpression.arguments[callee.name='liveQuery']",
          message:
            'fromStore(liveQuery(…)) goes stale when a prop changes. Use $derived.by: read the props synchronously, then return liveQuery(…) built from those values.',
        },
      ],
    },
  },
  {
    files: ['src/domain/**/*.ts'],
    rules: {
      'no-restricted-imports': ['error', {
        patterns: [{ regex: '^(?!\\./)', message: 'The domain imports only from the domain; packages, storage, UI and other I/O live outside it.' }],
      }],
      'no-restricted-globals': ['error',
        { name: 'crypto', message: 'Take the id as a parameter; the caller creates it.' },
      ],
      'no-restricted-properties': ['error',
        { object: 'globalThis', property: 'crypto', message: 'Take the id as a parameter; the caller creates it.' },
        { object: 'Date', property: 'now', message: 'Take the current time as a parameter; the caller reads the clock.' },
        { object: 'Math', property: 'random', message: 'Take the random value as a parameter; the caller creates it.' },
      ],
      'no-restricted-syntax': ['error', {
        selector: 'NewExpression[callee.name="Date"][arguments.length=0]',
        message: 'Take the current time as a parameter; the caller reads the clock.',
      }],
    },
  },
  {
    files: ['src/domain/**/*.test.ts'],
    rules: {
      'no-restricted-imports': ['error', {
        patterns: [{ regex: '^(?!\\./|vitest$)', message: 'Domain tests import only the domain and vitest.' }],
      }],
    },
  },
);
