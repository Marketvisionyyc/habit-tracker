# Habit Tracker

A mobile habit-tracking app built with Expo and React Native. Check in daily, maintain streaks, take on timed challenges, and watch your progress grow.

## Features

- **Daily check-ins** — tap to log habits; volume habits (e.g. "Drink 8 glasses of water") track multiple reps per day
- **Streaks** — consecutive days where every habit is completed
- **Challenges** — pick a set of habits and a duration (3, 5, or 7 days); claim a reward when you finish
- **Progress** — weekly bar chart and a 90-day calendar heatmap per habit
- **History** — full log of past completions
- **Reminders** — optional daily push notifications per habit and per to-do item
- **Onboarding** — guided 3-step flow to pick starter habits and kick off a first challenge

## Tech Stack

| Layer | Library |
|---|---|
| Framework | Expo SDK 54 |
| UI | React Native 0.81.5 + React 19 |
| Routing | expo-router v6 (file-based) |
| State | React Context + AsyncStorage |
| Notifications | expo-notifications |
| Animations | react-native-reanimated + expo-haptics |

React Native New Architecture (Fabric + JSI) and the React Compiler are both enabled.

## Getting Started

```bash
npm install
npm start        # opens Expo Dev Tools — choose iOS / Android / Web
```

Requires [Node.js](https://nodejs.org) and the [Expo CLI](https://docs.expo.dev/get-started/installation/).  
For device testing install [Expo Go](https://expo.dev/go) or run a local simulator/emulator.

## Project Structure

```
app/
  _layout.tsx             # root Stack + AppProvider + onboarding guard
  (tabs)/                 # bottom-tab group (Today, Challenges, Progress, History)
  onboarding.tsx          # first-launch flow
  create-habit.tsx        # modal — new habit
  edit-habit.tsx          # modal — edit habit
  new-challenge.tsx       # modal — new challenge
  challenge-complete.tsx  # modal — reward screen
store/
  index.tsx               # AppContext / AppProvider / useApp()
  types.ts                # Habit, HabitLog, Challenge, Todo
components/
  habit-card.tsx
  calendar-heatmap.tsx
  celebration-overlay.tsx
  all-done-overlay.tsx
  time-wheel-picker.tsx
hooks/
  use-notifications.ts
constants/
  theme.ts                # Colors, Palette, Fonts, HABIT_ICONS
```

## Scripts

```bash
npm run android      # Android emulator / device
npm run ios          # iOS simulator / device
npm run web          # browser
npm run lint         # ESLint
```
