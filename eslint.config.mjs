// Module boundaries, enforced by Nx: teams may share libraries,
// but no app may import another team's app code directly.
import nx from '@nx/eslint-plugin';

export default [
  { ignores: ['**/dist', '**/.next', '**/node_modules', '**/public'] },
  {
    files: ['**/*.{js,jsx,mjs}'],
    plugins: { '@nx': nx },
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    rules: {
      '@nx/enforce-module-boundaries': [
        'error',
        {
          depConstraints: [
            { sourceTag: 'type:app', onlyDependOnLibsWithTags: ['type:lib'] },
            { sourceTag: 'type:lib', onlyDependOnLibsWithTags: ['type:lib'] },
          ],
        },
      ],
    },
  },
];
