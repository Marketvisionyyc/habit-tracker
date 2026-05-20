# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Commands

```bash
npm start          # start Expo dev server (choose platform interactively)
npm run android    # start for Android emulator/device
npm run ios        # start for iOS simulator/device
npm run web        # start for web browser
npm run lint       # run ESLint (eslint-config-expo/flat)
npm run reset-project  # move starter code to app-example/ and blank out app/
```

There is no test suite configured.

## Architecture

This is an **Expo SDK 54** habit-tracking app with **React Native 0.81.5** and **React 19**. Three non-default features are enabled in `app.json`:
- `newArchEnabled: true` — React Native New Architecture (Fabric + JSI)
- `reactCompiler: true` — React Compiler (auto-memoization)
- `typedRoutes: true` — type-safe `expo-router` link hrefs

### State Management (`store/`)

All app state lives in a single React Context (`store/index.tsx`). `AppProvider` wraps the root layout and exposes `useApp()` to every screen. State is persisted to `@react-native-async-storage/async-storage` under fixed keys (`@ht/habits`, `@ht/logs`, `@ht/challenges`, `@ht/onboarding`, `@ht/todos`).

Core domain types (`store/types.ts`):
- `Habit` — `daily` (one check-in) or `volume` (N check-ins per day); has optional `reminderTime`
- `HabitLog` — one record per habit per day, tracking `count` and timestamps
- `Challenge` — a set of habits to complete every day for `durationDays`; transitions `completed → rewardClaimed`
- `Todo` — one-off tasks with optional daily notification

Key computed helpers on the context: `getTodayLog`, `isComplete`, `getStreak`, `getActive`, `isChallengeDone`, `getWeekData`, `getDayData`, `getRate`.

### Routing (`app/`)

Uses **expo-router v6** file-based routing. `app/_layout.tsx` wraps everything in `AppProvider`, then guards navigation: if `onboardingComplete` is false the user is redirected to `/onboarding`; once complete they are sent to `/(tabs)`.

**Tabs** (`app/(tabs)/`):
- `index.tsx` — Today tab (daily habit check-ins)
- `challenges.tsx` — Challenges tab
- `progress.tsx` — Progress tab
- `history.tsx` — History tab

**Modal stack screens** (presented over tabs):
- `onboarding.tsx` — 3-slide onboarding (welcome → pick habits → start challenge); `gestureEnabled: false`
- `create-habit.tsx` / `edit-habit.tsx` — habit creation/editing modals
- `new-challenge.tsx` — start a new challenge
- `challenge-complete.tsx` — reward screen after a challenge finishes; `gestureEnabled: false`

The `explore.tsx` file exists but its tab entry uses `href: null` (hidden).

### Notifications (`hooks/use-notifications.ts`)

`requestNotificationPermission()` and `scheduleHabitReminders(habits)` are the public API. Android requires a notification channel (`habits`). Habit reminders are scheduled as daily triggers via `expo-notifications`. Todos can also schedule daily notifications stored as `notificationId` on the `Todo` object and cancelled on delete. All notification calls are no-ops on web.

### Theming

`constants/theme.ts` exports `Colors` (light/dark palettes) and `Fonts` (platform-specific font stacks). Components consume these via:
- `hooks/use-theme-color.ts` — resolves a color name from the palette with optional per-component overrides
- `components/themed-text.tsx` / `components/themed-view.tsx` — drop-in themed wrappers

`hooks/use-color-scheme.ts` re-exports `useColorScheme` from React Native; `hooks/use-color-scheme.web.ts` adds a hydration guard (SSR always starts as `'light'`).

Note: `onboarding.tsx` and some screens use hardcoded dark colors (`#0A0A12`, `#1E1E2E`, `#2D2D44`) rather than the theme system — the app is effectively dark-only.

### Platform-specific files

Expo resolves `.ios.tsx` / `.web.ts` variants automatically:
- `components/ui/icon-symbol.ios.tsx` — uses native `expo-symbols` `SymbolView`
- `components/ui/icon-symbol.tsx` — fallback using `@expo/vector-icons` MaterialIcons; requires a manual SF Symbol → Material Icon mapping in `MAPPING`

When adding new icons, add the SF Symbol name → MaterialIcons name entry to `MAPPING` in [components/ui/icon-symbol.tsx](components/ui/icon-symbol.tsx).

### Path alias

`@/*` resolves to the repo root (configured in `tsconfig.json`). All internal imports use this alias.
