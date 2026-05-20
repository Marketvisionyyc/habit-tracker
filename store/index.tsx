import React, { createContext, useContext, useEffect, useState } from 'react';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { Habit, HabitLog, Challenge, Todo } from './types';

const KEYS = {
  HABITS: '@ht/habits',
  LOGS: '@ht/logs',
  CHALLENGES: '@ht/challenges',
  ONBOARDING: '@ht/onboarding',
  TODOS: '@ht/todos',
};

function uid(): string {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

function todayStr(): string {
  return new Date().toISOString().split('T')[0];
}

interface AppContextType {
  habits: Habit[];
  logs: HabitLog[];
  challenges: Challenge[];
  todos: Todo[];
  onboardingComplete: boolean;
  isLoading: boolean;
  addHabit: (data: Omit<Habit, 'id' | 'createdAt'>) => Promise<Habit>;
  addHabits: (dataList: Omit<Habit, 'id' | 'createdAt'>[]) => Promise<Habit[]>;
  updateHabit: (id: string, updates: Partial<Omit<Habit, 'id' | 'createdAt'>>) => Promise<void>;
  deleteHabit: (habitId: string) => Promise<void>;
  logHabit: (habitId: string) => Promise<{ log: HabitLog; wasCompleted: boolean }>;
  completeOnboarding: () => Promise<void>;
  startChallenge: (data: Omit<Challenge, 'id' | 'completed' | 'rewardClaimed'>) => Promise<Challenge>;
  claimReward: (challengeId: string) => Promise<void>;
  addTodo: (text: string, reminderHour?: number, reminderMinute?: number, reminderIsAM?: boolean) => Promise<void>;
  toggleTodo: (id: string) => Promise<void>;
  deleteTodo: (id: string) => Promise<void>;
  getTodayLog: (habitId: string) => HabitLog | undefined;
  isComplete: (habit: Habit) => boolean;
  getStreak: () => number;
  getActive: () => Challenge | undefined;
  getChallengeDay: (c: Challenge) => number;
  isChallengeDone: (c: Challenge) => boolean;
  getWeekData: () => { date: string; label: string; rate: number }[];
  getDayData: (days: number) => { date: string; rate: number }[];
  getRate: (habitId: string) => number;
}

const AppContext = createContext<AppContextType | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [habits, setHabits] = useState<Habit[]>([]);
  const [logs, setLogs] = useState<HabitLog[]>([]);
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [todos, setTodos] = useState<Todo[]>([]);
  const [onboardingComplete, setOnboardingComplete] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const [h, l, c, o, t] = await Promise.all([
          AsyncStorage.getItem(KEYS.HABITS),
          AsyncStorage.getItem(KEYS.LOGS),
          AsyncStorage.getItem(KEYS.CHALLENGES),
          AsyncStorage.getItem(KEYS.ONBOARDING),
          AsyncStorage.getItem(KEYS.TODOS),
        ]);
        if (h) setHabits(JSON.parse(h));
        if (l) setLogs(JSON.parse(l));
        if (c) setChallenges(JSON.parse(c));
        if (o) setOnboardingComplete(true);
        if (t) setTodos(JSON.parse(t));
      } catch {
        // start with empty state on error
      } finally {
        setIsLoading(false);
      }
    }
    load();
  }, []);

  async function addHabit(data: Omit<Habit, 'id' | 'createdAt'>): Promise<Habit> {
    const habit: Habit = { ...data, id: uid(), createdAt: new Date().toISOString() };
    const next = [...habits, habit];
    setHabits(next);
    await AsyncStorage.setItem(KEYS.HABITS, JSON.stringify(next));
    return habit;
  }

  async function addHabits(dataList: Omit<Habit, 'id' | 'createdAt'>[]): Promise<Habit[]> {
    const created: Habit[] = dataList.map(data => ({ ...data, id: uid(), createdAt: new Date().toISOString() }));
    const next = [...habits, ...created];
    setHabits(next);
    await AsyncStorage.setItem(KEYS.HABITS, JSON.stringify(next));
    return created;
  }

  async function updateHabit(id: string, updates: Partial<Omit<Habit, 'id' | 'createdAt'>>): Promise<void> {
    const next = habits.map(h => (h.id === id ? { ...h, ...updates } : h));
    setHabits(next);
    await AsyncStorage.setItem(KEYS.HABITS, JSON.stringify(next));
  }

  async function deleteHabit(habitId: string): Promise<void> {
    const nextHabits = habits.filter(h => h.id !== habitId);
    const nextLogs = logs.filter(l => l.habitId !== habitId);
    setHabits(nextHabits);
    setLogs(nextLogs);
    await Promise.all([
      AsyncStorage.setItem(KEYS.HABITS, JSON.stringify(nextHabits)),
      AsyncStorage.setItem(KEYS.LOGS, JSON.stringify(nextLogs)),
    ]);
  }

  async function logHabit(habitId: string): Promise<{ log: HabitLog; wasCompleted: boolean }> {
    const habit = habits.find(h => h.id === habitId);
    if (!habit) throw new Error('Habit not found');

    const date = todayStr();
    const existing = logs.find(l => l.habitId === habitId && l.date === date);
    const now = new Date().toISOString();
    let wasCompleted = false;
    let newLog: HabitLog;

    if (existing) {
      if (existing.count >= habit.targetCount) {
        return { log: existing, wasCompleted: false };
      }
      const newCount = existing.count + 1;
      wasCompleted = newCount === habit.targetCount;
      newLog = { ...existing, count: newCount, timestamps: [...existing.timestamps, now] };
      const nextLogs = logs.map(l => (l.id === existing.id ? newLog : l));
      setLogs(nextLogs);
      await AsyncStorage.setItem(KEYS.LOGS, JSON.stringify(nextLogs));
    } else {
      wasCompleted = habit.targetCount === 1;
      newLog = { id: uid(), habitId, date, count: 1, timestamps: [now] };
      const nextLogs = [...logs, newLog];
      setLogs(nextLogs);
      await AsyncStorage.setItem(KEYS.LOGS, JSON.stringify(nextLogs));
    }

    return { log: newLog, wasCompleted };
  }

  async function completeOnboarding(): Promise<void> {
    setOnboardingComplete(true);
    await AsyncStorage.setItem(KEYS.ONBOARDING, 'true');
  }

  async function startChallenge(data: Omit<Challenge, 'id' | 'completed' | 'rewardClaimed'>): Promise<Challenge> {
    const challenge: Challenge = { ...data, id: uid(), completed: false, rewardClaimed: false };
    const next = [...challenges, challenge];
    setChallenges(next);
    await AsyncStorage.setItem(KEYS.CHALLENGES, JSON.stringify(next));
    return challenge;
  }

  async function claimReward(challengeId: string): Promise<void> {
    const next = challenges.map(c =>
      c.id === challengeId ? { ...c, completed: true, rewardClaimed: true } : c
    );
    setChallenges(next);
    await AsyncStorage.setItem(KEYS.CHALLENGES, JSON.stringify(next));
  }

  async function addTodo(
    text: string,
    reminderHour?: number,
    reminderMinute?: number,
    reminderIsAM?: boolean,
  ): Promise<void> {
    let notificationId: string | undefined;
    let reminderTime: Todo['reminderTime'];

    if (reminderHour !== undefined && reminderMinute !== undefined && reminderIsAM !== undefined) {
      reminderTime = { hour: reminderHour, minute: reminderMinute, isAM: reminderIsAM };

      if (Platform.OS !== 'web') {
        const hour24 = reminderIsAM
          ? (reminderHour === 12 ? 0 : reminderHour)
          : (reminderHour === 12 ? 12 : reminderHour + 12);
        const now = new Date();
        const triggerDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hour24, reminderMinute, 0);
        if (triggerDate > now) {
          try {
            notificationId = await Notifications.scheduleNotificationAsync({
              content: { title: '📋 Task Reminder', body: text, sound: true },
              trigger: {
                type: Notifications.SchedulableTriggerInputTypes.DAILY,
                hour: hour24,
                minute: reminderMinute,
              },
            });
          } catch { /* ignore */ }
        }
      }
    }

    const todo: Todo = {
      id: uid(),
      text,
      done: false,
      createdAt: new Date().toISOString(),
      reminderTime,
      notificationId,
    };
    const next = [...todos, todo];
    setTodos(next);
    await AsyncStorage.setItem(KEYS.TODOS, JSON.stringify(next));
  }

  async function toggleTodo(id: string): Promise<void> {
    const next = todos.map(t => (t.id === id ? { ...t, done: !t.done } : t));
    setTodos(next);
    await AsyncStorage.setItem(KEYS.TODOS, JSON.stringify(next));
  }

  async function deleteTodo(id: string): Promise<void> {
    const todo = todos.find(t => t.id === id);
    if (todo?.notificationId && Platform.OS !== 'web') {
      try {
        await Notifications.cancelScheduledNotificationAsync(todo.notificationId);
      } catch { /* ignore */ }
    }
    const next = todos.filter(t => t.id !== id);
    setTodos(next);
    await AsyncStorage.setItem(KEYS.TODOS, JSON.stringify(next));
  }

  function getTodayLog(habitId: string): HabitLog | undefined {
    return logs.find(l => l.habitId === habitId && l.date === todayStr());
  }

  function isComplete(habit: Habit): boolean {
    const log = getTodayLog(habit.id);
    return !!log && log.count >= habit.targetCount;
  }

  function getStreak(): number {
    if (habits.length === 0) return 0;
    let streak = 0;
    const today = todayStr();
    const allDoneToday = habits.every(h => isComplete(h));
    const cursor = new Date();
    if (!allDoneToday) cursor.setDate(cursor.getDate() - 1);

    for (let i = 0; i < 365; i++) {
      const dateStr = cursor.toISOString().split('T')[0];
      if (dateStr === today && !allDoneToday) {
        cursor.setDate(cursor.getDate() - 1);
        continue;
      }
      const allDone = habits.every(h => {
        const log = logs.find(l => l.habitId === h.id && l.date === dateStr);
        return !!log && log.count >= h.targetCount;
      });
      if (!allDone) break;
      streak++;
      cursor.setDate(cursor.getDate() - 1);
    }
    return streak;
  }

  function getActive(): Challenge | undefined {
    return challenges.find(c => !c.rewardClaimed);
  }

  function getChallengeDay(c: Challenge): number {
    const start = new Date(c.startDate);
    const now = new Date();
    const diff = Math.floor((now.getTime() - start.getTime()) / 86400000);
    return Math.min(diff + 1, c.durationDays);
  }

  function isChallengeDone(c: Challenge): boolean {
    const start = new Date(c.startDate);
    const today = new Date();
    const elapsed = Math.floor((today.getTime() - start.getTime()) / 86400000);
    if (elapsed < c.durationDays - 1) return false;

    for (let i = 0; i < c.durationDays; i++) {
      const d = new Date(c.startDate);
      d.setDate(d.getDate() + i);
      const dateStr = d.toISOString().split('T')[0];
      const allDone = c.habitIds.every(habitId => {
        const habit = habits.find(h => h.id === habitId);
        if (!habit) return false;
        const log = logs.find(l => l.habitId === habitId && l.date === dateStr);
        return !!log && log.count >= habit.targetCount;
      });
      if (!allDone) return false;
    }
    return true;
  }

  function getDayData(days: number): { date: string; rate: number }[] {
    return Array.from({ length: days }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (days - 1 - i));
      const dateStr = d.toISOString().split('T')[0];
      const rate =
        habits.length === 0
          ? 0
          : habits.filter(h => {
              const log = logs.find(l => l.habitId === h.id && l.date === dateStr);
              return !!log && log.count >= h.targetCount;
            }).length / habits.length;
      return { date: dateStr, rate };
    });
  }

  function getWeekData(): { date: string; label: string; rate: number }[] {
    const days = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (6 - i));
      const dateStr = d.toISOString().split('T')[0];
      const rate =
        habits.length === 0
          ? 0
          : habits.filter(h => {
              const log = logs.find(l => l.habitId === h.id && l.date === dateStr);
              return !!log && log.count >= h.targetCount;
            }).length / habits.length;
      return { date: dateStr, label: days[d.getDay()], rate };
    });
  }

  function getRate(habitId: string): number {
    const habit = habits.find(h => h.id === habitId);
    if (!habit) return 0;
    let done = 0;
    let total = 0;
    for (let i = 0; i < 30; i++) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];
      if (dateStr < habit.createdAt.split('T')[0]) break;
      total++;
      const log = logs.find(l => l.habitId === habitId && l.date === dateStr);
      if (log && log.count >= habit.targetCount) done++;
    }
    return total === 0 ? 0 : done / total;
  }

  return (
    <AppContext.Provider
      value={{
        habits, logs, challenges, todos, onboardingComplete, isLoading,
        addHabit, addHabits, updateHabit, deleteHabit, logHabit, completeOnboarding, startChallenge, claimReward,
        addTodo, toggleTodo, deleteTodo,
        getTodayLog, isComplete, getStreak, getActive, getChallengeDay,
        isChallengeDone, getWeekData, getDayData, getRate,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp(): AppContextType {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
