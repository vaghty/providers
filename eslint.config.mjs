import tseslint from 'typescript-eslint';
import reactHooks from 'eslint-plugin-react-hooks';

export default tseslint.config(
  {
    ignores: ['dist', 'node_modules', 'coverage'],
  },
  {
    extends: [
      ...tseslint.configs.recommendedTypeChecked,
      reactHooks.configs.flat['recommended-latest'],
    ],
    files: ['**/*.{ts,tsx}'],
    languageOptions: {
      ecmaVersion: 2023,
      sourceType: 'module',
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/switch-exhaustiveness-check': 'error',
    },
  },
  // -- Clean architecture dependency rules (D3-T12) --
  // domain/ imports nothing from the rest of the app.
  {
    files: ['src/domain/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            { group: ['@/application/*', '@/application'], message: 'domain/ must not import from application/.' },
            { group: ['@/features/*', '@/features'], message: 'domain/ must not import from features/.' },
            { group: ['@/components/*', '@/components'], message: 'domain/ must not import from components/.' },
            { group: ['@/api/*', '@/api'], message: 'domain/ must not import from api/.' },
            { group: ['@/lib/*', '@/lib'], message: 'domain/ must not import from lib/.' },
            { group: ['@/auth/*', '@/auth'], message: 'domain/ must not import from auth/.' },
            { group: ['@/pwa/*', '@/pwa'], message: 'domain/ must not import from pwa/.' },
            { group: ['react', 'react-dom'], message: 'domain/ must be framework-free.' },
          ],
        },
      ],
    },
  },
  // application/ imports only from domain/ (and itself).
  {
    files: ['src/application/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            { group: ['@/features/*', '@/features'], message: 'application/ must not import from features/.' },
            { group: ['@/components/*', '@/components'], message: 'application/ must not import from components/.' },
            { group: ['@/api/*', '@/api'], message: 'application/ must not import from api/.' },
            { group: ['@/lib/*', '@/lib'], message: 'application/ must not import from lib/.' },
            { group: ['@/auth/*', '@/auth'], message: 'application/ must not import from auth/.' },
            { group: ['@/pwa/*', '@/pwa'], message: 'application/ must not import from pwa/.' },
          ],
        },
      ],
    },
  },
);