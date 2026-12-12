import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';

// Browser globals used in the app (listed explicitly so no extra packages are needed).
const browserGlobals = Object.fromEntries(
  [
    'window',
    'document',
    'navigator',
    'console',
    'fetch',
    'setTimeout',
    'clearTimeout',
    'setInterval',
    'clearInterval',
    'requestAnimationFrame',
    'cancelAnimationFrame',
    'URL',
    'URLSearchParams',
    'AbortController',
    'IntersectionObserver',
    'ResizeObserver',
    'HTMLElement',
    'Intl',
    'localStorage',
    'sessionStorage',
    'location',
    'history',
    'Event',
    'CustomEvent',
    'KeyboardEvent',
  ].map((name) => [name, 'readonly']),
);

export default [
  { ignores: ['dist/**', 'node_modules/**'] },
  {
    files: ['**/*.{js,jsx}'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      parserOptions: { ecmaFeatures: { jsx: true } },
      globals: browserGlobals,
    },
    plugins: {
      'react-hooks': reactHooks,
      'react-refresh': reactRefresh,
    },
    rules: {
      ...reactHooks.configs['recommended-latest'].rules,
      'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
      'no-undef': 'error',
      'no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
      'no-var': 'error',
      'prefer-const': 'error',
      eqeqeq: ['error', 'always'],
      'no-console': 'error',
      'no-duplicate-imports': 'error',
      curly: ['error', 'all'],
    },
  },
  {
    files: ['vite.config.js', 'eslint.config.js'],
    languageOptions: { globals: { process: 'readonly' } },
  },
];
