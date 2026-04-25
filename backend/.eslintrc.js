import js from '@eslint/js'
import tsParser from '@typescript-eslint/parser'

export default {
  parser: tsParser,
  extends: [
    js.configs.recommended,
    'plugin:@typescript-eslint/recommended',
  ],
  parserOptions: {
    ecmaVersion: 2024,
    sourceType: 'module',
  },
  env: {
    node: true,
    es2024: true,
  },
  rules: {
    '@typescript-eslint/no-unused-vars': ['warn', { argsIgnorePattern: '^_' }],
    '@typescript-eslint/no-explicit-any': 'off',
  },
}
