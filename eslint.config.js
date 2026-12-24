import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'

export default tseslint.config(
  { ignores: ['dist', 'dist-produccion', 'node_modules'] },
  {
    files: ['**/*.{js,jsx}'],
    languageOptions: {
      ecmaVersion: 2022,
      globals: globals.browser,
      parserOptions: {
        ecmaFeatures: { jsx: true },
        sourceType: 'module',
      },
    },
    plugins: {
      'react-hooks': reactHooks,
      'react-refresh': reactRefresh,
    },
    rules: {
      ...js.configs.recommended.rules,
      ...reactHooks.configs.recommended.rules,
      'no-unused-vars': ['warn', { varsIgnorePattern: '^[A-Z_]' }],
      'react-refresh/only-export-components': [
        'warn',
        { allowConstantExport: true },
      ],
    },
  },
  {
    // Unidades (regla del CRM, src/lib/unidadIcono.js): carpa = 🏠 y
    // sombrilla = 🏖️ salen siempre de unidadIcono. En /reservar, Mi cuenta y
    // /r/ están prohibidos los íconos de lucide para unidades. (El ícono de
    // "Carpas & Sombrillas" del cotizador es un servicio, no una unidad.)
    files: ['src/pages/Reservar.jsx', 'src/pages/MiCuenta.jsx', 'src/pages/ReservaPublica.jsx', 'src/features/reservas/**/*.{js,jsx}', 'src/features/cuenta/**/*.{js,jsx}', 'src/features/pagos/**/*.{js,jsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: 'lucide-react',
              importNames: ['Tent', 'TentTree', 'Umbrella', 'UmbrellaOff'],
              message: 'Para unidades se usa unidadIcono (src/lib/unidadIcono.js), como en el CRM: nunca Tent / Umbrella.',
            },
          ],
        },
      ],
    },
  },
  {
    // Archivos que corren en Node, no en el browser: la config de Playwright,
    // los tests e2e y los scripts (process.env, Buffer, etc.).
    files: ['playwright.config.js', 'vitest.config.js', 'e2e/**/*.{js,jsx}', 'scripts/**/*.{js,mjs}'],
    languageOptions: {
      globals: { ...globals.browser, ...globals.node },
    },
  },
  {
    files: ['**/*.{ts,tsx}'],
    extends: [...tseslint.configs.recommended],
    languageOptions: {
      ecmaVersion: 2022,
      globals: globals.browser,
      parserOptions: {
        ecmaFeatures: { jsx: true },
      },
    },
    plugins: {
      'react-hooks': reactHooks,
      'react-refresh': reactRefresh,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'react-refresh/only-export-components': [
        'warn',
        { allowConstantExport: true },
      ],
      '@typescript-eslint/no-explicit-any': 'off',
    },
  },
)
