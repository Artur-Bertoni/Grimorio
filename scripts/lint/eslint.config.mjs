import js from '@eslint/js'
import { defineConfig } from 'eslint/config'
import prettier from 'eslint-config-prettier'
import boundaries from 'eslint-plugin-boundaries'
import reactHooks from 'eslint-plugin-react-hooks'
import globals from 'globals'
import tseslint from 'typescript-eslint'

/* ---------- REGRAS COMUNS ---------- */

const comuns = {
  'no-console': 'error',
  eqeqeq: ['error', 'smart'],
  'no-var': 'off',
}

const naoUsados = {
  args: 'after-used',
  argsIgnorePattern: '^_',
  varsIgnorePattern: '^_',
  caughtErrors: 'none',
  ignoreRestSiblings: true,
}

/* ---------- FRONTEIRAS DO APP ---------- */

const APP = 'web/app/src'

const PUBLICOS = {
  campaigns: ['CampaignList.tsx', 'CampaignHome.tsx', 'PendingScreen.tsx', 'package.ts', 'discover-window.tsx', 'discover-data.ts', 'campaign-parts.tsx', 'share-window.tsx'],
  cast: ['Cast.tsx', 'cast-state.ts', 'cast-forms.tsx', 'cast-people.ts', 'open-item.ts', 'story.tsx', 'viewer.tsx'],
  dice: ['dice.ts', 'dice-window.tsx'],
  library: ['Library.tsx', 'BookIndex.tsx', 'open-book.ts', 'pdf.ts', 'refs.ts', 'search.ts', 'search-window.tsx'],
  map: ['Map.tsx', 'map-turn.ts', 'map-templates-gallery.tsx', 'map-templates.ts', 'map-image.ts', 'templates/plan.ts'],
  schedule: ['Schedule.tsx', 'ScheduleNotice.tsx', 'schedule-state.ts'],
  sessions: ['Sessions.tsx', 'Session.tsx', 'session-state.ts', 'session-list.ts', 'session-forms.tsx', 'summaries.ts', 'initiative.tsx', 'scene-window.tsx'],
  settings: ['Settings.tsx'],
  sheets: ['SheetList.tsx', 'sheets.ts', 'sheet.tsx', 'sheet-window.tsx', 'sheet-create.ts', 'sheet-model.tsx', 'sheet-owner.tsx'],
  install: ['install.ts', 'install-window.tsx', 'InstallNotice.tsx'],
  social: ['social-state.ts', 'profile-window.tsx', 'social-panel.tsx', 'push.ts', 'PendingNotice.tsx', 'photo.ts', 'achievements.tsx', 'achievements-state.ts'],
  soundtrack: ['player.ts', 'soundtrack.tsx'],
  support: ['support.tsx', 'storage-full.tsx'],
  table: ['Table.tsx', 'release.tsx', 'add-players.tsx'],
}

const areaPublica = Object.entries(PUBLICOS).map(([area, arquivos]) => ({
  type: 'area',
  captured: { area },
  fileInternalPath: arquivos,
}))

const fronteiras = {
  plugins: { boundaries },
  settings: {
    'import/resolver': { typescript: { project: 'web/app/tsconfig.app.json' } },
    'boundaries/include': [APP + '/**/*'],
    'boundaries/ignore': [APP + '/main.tsx'],
    'boundaries/elements': [
      { type: 'casca', pattern: APP + '/app', partialMatch: false },
      { type: 'shared', pattern: APP + '/shared' },
      { type: 'area', pattern: APP + '/features/*', capture: ['area'] },
      { type: 'nucleo', pattern: APP + '/{immersion,motion,theme,tour}' },
    ],
  },
  rules: {
    'boundaries/dependencies': [
      'error',
      {
        default: 'disallow',
        policies: [
          { from: { element: { type: 'casca' } }, allow: { to: { element: { type: ['casca', 'shared', 'area', 'nucleo'] } } } },
          { from: { element: { type: 'shared' } }, allow: { to: { element: { type: ['shared', 'nucleo'] } } } },
          { from: { element: { type: 'nucleo' } }, allow: { to: { element: [{ type: ['shared', 'nucleo'] }, ...areaPublica] } } },
          { from: { element: { type: 'area' } }, allow: { to: { element: [{ type: ['shared', 'nucleo'] }, ...areaPublica] } } },
          { from: { element: { type: 'area' } }, allow: { dependency: { relationship: { to: 'internal' } } } },
        ],
      },
    ],
  },
}

/* ---------- CONFIGURACAO ---------- */

export default defineConfig(
  { ignores: ['**/node_modules/**', '**/dist/**', 'web/app/src/**/*.d.ts'] },
  {
    files: ['web/app/src/**/*.{ts,tsx}'],
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    plugins: { 'react-hooks': reactHooks },
    languageOptions: { globals: globals.browser },
    rules: {
      ...comuns,
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'warn',
      '@typescript-eslint/no-unused-vars': ['error', naoUsados],
    },
  },
  { files: ['web/app/src/**/*.{ts,tsx}'], ...fronteiras },
  {
    files: ['web/site/js/**/*.js'],
    extends: [js.configs.recommended],
    languageOptions: { sourceType: 'script', globals: { ...globals.browser, T: 'readonly', daApi: 'readonly' } },
    rules: { ...comuns, 'no-unused-vars': ['error', naoUsados] },
  },
  {
    files: ['scripts/**/*.mjs'],
    extends: [js.configs.recommended],
    languageOptions: { globals: { ...globals.node, ...globals.browser } },
    rules: { ...comuns, 'no-console': 'off', 'no-unused-vars': ['error', naoUsados] },
  },
  {
    files: ['web/app/*.ts'],
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    languageOptions: { globals: globals.node },
    rules: { ...comuns, '@typescript-eslint/no-unused-vars': ['error', naoUsados] },
  },
  prettier,
)
