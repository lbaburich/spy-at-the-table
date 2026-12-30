import reactHooks from 'eslint-plugin-react-hooks';
import { defineConfig, globalIgnores } from 'eslint/config';
import tseslint from 'typescript-eslint';

export default defineConfig([
  globalIgnores([
    'backlog/',
    'evidence/',
    'docs/',
    '.claude/',
    'dist/',
    'playwright-report/',
    'test-results/',
    '**/*.md',
  ]),
  tseslint.configs.strictTypeChecked,
  reactHooks.configs.flat.recommended,
  {
    languageOptions: {
      parserOptions: { projectService: true },
    },
  },
  {
    // The config files in plain JavaScript are not part of the TypeScript project.
    files: ['**/*.js'],
    extends: [tseslint.configs.disableTypeChecked],
  },
]);
