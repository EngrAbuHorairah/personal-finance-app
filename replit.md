# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

## Artifacts

### `artifacts/finance` — Personal Finance (Expo)

Fully offline personal finance mobile app (Android-first, installable via APK). All data lives in AsyncStorage; no backend.

**Features**

- Dashboard with monthly hero card, top spending vs budgets, recent activity, quick links
- Quick-add transactions (numpad, smart category, repeat options)
- Calculator with 4 modes: Basic (with history), EMI (with amortization), Savings goal, Salary 50/30/20
- Floating mini calculator (draggable)
- Loans (given / taken) with EMI schedule and payment tracking
- Recurring transactions runner
- Budgets with alerts
- Insights with SVG bar/donut charts (`react-native-svg`)
- Material You theming: system/light/dark/AMOLED + 8 accent swatches
- App lock: PIN (hashed via `expo-crypto` + `expo-secure-store`) and biometric (`expo-local-authentication`)
- JSON backup/restore (`expo-document-picker`, `expo-file-system/legacy`, `expo-sharing`)
- Default currency ₹ (configurable)

**Layout**

- 5 tabs: Dashboard, Loans, Add (center FAB), Calculator, Settings
- Provider stack: Settings → Data → Security → AppLockGate → ThemedRoot

**Important conventions**

- Use `expo-file-system/legacy` for file IO (file-system v19's classic API).
- Native module versions are pinned to SDK 54 compatible (`expo install` is the source of truth).
- Web is a development convenience; full functionality requires a real device (SecureStore, biometrics, Sharing are guarded).

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.
