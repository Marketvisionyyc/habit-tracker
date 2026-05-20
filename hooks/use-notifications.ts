import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { Habit } from '@/store/types';

if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

export async function requestNotificationPermission(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('habits', {
      name: 'Habit Reminders',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#7C3AED',
    });
  }
  const { status } = await Notifications.requestPermissionsAsync();
  return status === 'granted';
}

export async function scheduleHabitReminders(habits: Habit[]): Promise<void> {
  if (Platform.OS === 'web') return;
  await Notifications.cancelAllScheduledNotificationsAsync();

  for (const habit of habits) {
    if (!habit.reminderTime) continue;
    const { hour, minute, isAM } = habit.reminderTime;
    const hour24 = isAM
      ? hour === 12 ? 0 : hour
      : hour === 12 ? 12 : hour + 12;

    await Notifications.scheduleNotificationAsync({
      content: {
        title: `${habit.icon} Time for ${habit.name}!`,
        body: `Don't let your streak slip — check in now.`,
        sound: true,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour: hour24,
        minute,
      },
    });
  }
}
