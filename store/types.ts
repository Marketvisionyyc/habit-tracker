export type HabitType = 'daily' | 'volume';

export interface ReminderTime {
  hour: number;   // 1–12
  minute: number; // 0–55 (multiples of 5)
  isAM: boolean;
}

export interface Habit {
  id: string;
  name: string;
  icon: string;
  color: string;
  type: HabitType;
  targetCount: number;
  createdAt: string;
  reminderTime?: ReminderTime;
}

export interface HabitLog {
  id: string;
  habitId: string;
  date: string;
  count: number;
  timestamps: string[];
}

export interface Challenge {
  id: string;
  name: string;
  durationDays: number;
  habitIds: string[];
  startDate: string;
  completed: boolean;
  rewardClaimed: boolean;
}

export interface Todo {
  id: string;
  text: string;
  done: boolean;
  createdAt: string;
  reminderTime?: ReminderTime;
  notificationId?: string;
}
