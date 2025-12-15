/** @type {import('eslint').Linter.Config} */
module.exports = {
  root: true,
  env: { es2022: true, node: true },
  parserOptions: { ecmaVersion: 2022, sourceType: 'module' },
  ignorePatterns: [
    'node_modules/',
    'dist/',
    'build/',
    'coverage/',
    'apps/**/.next/',
    'apps/**/dist/',
    'apps/**/coverage/',
  ],
  extends: ['eslint:recommended', 'prettier'],
};

