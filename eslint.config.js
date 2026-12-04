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
    rules: { '@typescript-eslint/no-unused-vars': ['error', { ignoreRestSiblings: true }] },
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
);
