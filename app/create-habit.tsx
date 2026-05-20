import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { Colors, HABIT_ICONS, Palette } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useApp } from '@/store';
import { ReminderTime } from '@/store/types';
import { TimeWheelPicker } from '@/components/time-wheel-picker';
import { scheduleHabitReminders } from '@/hooks/use-notifications';

const DEFAULT_REMINDER: ReminderTime = { hour: 8, minute: 0, isAM: true };

export default function CreateHabitScreen() {
  const scheme = useColorScheme() ?? 'light';
  const colors = Colors[scheme];
  const router = useRouter();
  const { addHabit, habits } = useApp();

  const [name, setName] = useState('');
  const [icon, setIcon] = useState<string>(HABIT_ICONS[0]);
  const [color, setColor] = useState<string>(Palette.habitColors[0]);
  const [type, setType] = useState<'daily' | 'volume'>('daily');
  const [targetCount, setTargetCount] = useState(3);
  const [remindersOn, setRemindersOn] = useState(false);
  const [reminderTime, setReminderTime] = useState<ReminderTime>(DEFAULT_REMINDER);

  async function handleCreate() {
    const trimmed = name.trim();
    if (!trimmed) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    const habit = await addHabit({
      name: trimmed,
      icon,
      color,
      type,
      targetCount: type === 'daily' ? 1 : targetCount,
      reminderTime: remindersOn ? reminderTime : undefined,
    });
    await scheduleHabitReminders([...habits, habit]);
    router.back();
  }

  const valid = name.trim().length > 0;

  const rTimeLabel =
    remindersOn
      ? `${reminderTime.hour}:${String(reminderTime.minute).padStart(2, '0')} ${reminderTime.isAM ? 'AM' : 'PM'}`
      : 'Off';

  return (
    <KeyboardAvoidingView
      style={[styles.root, { backgroundColor: colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={[styles.heading, { color: colors.text }]}>New Habit</Text>

        <Text style={[styles.label, { color: colors.subtext }]}>Habit name</Text>
        <TextInput
          style={[styles.input, { backgroundColor: colors.surface, color: colors.text, borderColor: colors.border }]}
          placeholder="e.g. Drink water, Morning run…"
          placeholderTextColor={colors.subtext}
          value={name}
          onChangeText={setName}
          autoFocus
          returnKeyType="done"
        />

        <Text style={[styles.label, { color: colors.subtext }]}>Choose an icon</Text>
        <View style={styles.iconGrid}>
          {HABIT_ICONS.map(i => (
            <Pressable
              key={i}
              onPress={() => setIcon(i)}
              style={[
                styles.iconOption,
                { backgroundColor: colors.surface, borderColor: colors.border },
                icon === i && { backgroundColor: `${color}22`, borderColor: color },
              ]}
            >
              <Text style={styles.iconEmoji}>{i}</Text>
            </Pressable>
          ))}
        </View>

        <Text style={[styles.label, { color: colors.subtext }]}>Choose a color</Text>
        <View style={styles.colorRow}>
          {Palette.habitColors.map(c => (
            <Pressable
              key={c}
              onPress={() => setColor(c)}
              style={[
                styles.colorDot,
                { backgroundColor: c },
                color === c && styles.colorDotSelected,
              ]}
            />
          ))}
        </View>

        <Text style={[styles.label, { color: colors.subtext }]}>Habit type</Text>
        <View style={styles.typeRow}>
          {(['daily', 'volume'] as const).map(t => (
            <Pressable
              key={t}
              onPress={() => setType(t)}
              style={[
                styles.typeBtn,
                type === t
                  ? { backgroundColor: color }
                  : { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1.5 },
              ]}
            >
              <Text style={[styles.typeBtnText, { color: type === t ? '#fff' : colors.subtext }]}>
                {t === 'daily' ? 'Once a day' : 'Multiple times'}
              </Text>
              <Text style={[styles.typeDesc, { color: type === t ? 'rgba(255,255,255,0.75)' : colors.subtext }]}>
                {t === 'daily' ? 'One check-in per day' : 'Track reps or sessions'}
              </Text>
            </Pressable>
          ))}
        </View>

        {type === 'volume' && (
          <View style={styles.counterSection}>
            <Text style={[styles.label, { color: colors.subtext }]}>Times per day</Text>
            <View style={styles.counter}>
              <Pressable
                onPress={() => setTargetCount(n => Math.max(2, n - 1))}
                style={[styles.counterBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
              >
                <Text style={[styles.counterBtnText, { color: colors.text }]}>−</Text>
              </Pressable>
              <Text style={[styles.counterNum, { color: colors.text }]}>{targetCount}</Text>
              <Pressable
                onPress={() => setTargetCount(n => Math.min(20, n + 1))}
                style={[styles.counterBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
              >
                <Text style={[styles.counterBtnText, { color: colors.text }]}>+</Text>
              </Pressable>
            </View>
          </View>
        )}

        {/* ── Daily Reminder ── */}
        <View style={[styles.reminderCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.reminderHeader}>
            <View style={styles.reminderHeaderLeft}>
              <Text style={styles.reminderBell}>🔔</Text>
              <View>
                <Text style={[styles.reminderTitle, { color: colors.text }]}>Daily reminder</Text>
                <Text style={[styles.reminderSub, { color: colors.subtext }]}>{rTimeLabel}</Text>
              </View>
            </View>
            <Switch
              value={remindersOn}
              onValueChange={v => {
                setRemindersOn(v);
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              }}
              trackColor={{ false: colors.border, true: `${color}88` }}
              thumbColor={remindersOn ? color : colors.subtext}
            />
          </View>

          {remindersOn && (
            <View style={styles.wheelWrapper}>
              <Text style={[styles.wheelLabel, { color: colors.subtext }]}>
                Remind me to {icon} {name.trim() || 'do this'} at…
              </Text>
              <TimeWheelPicker
                value={reminderTime}
                onChange={setReminderTime}
                textColor={colors.text}
                subColor={colors.subtext}
                surfaceColor={colors.card}
                primaryColor={color}
              />
            </View>
          )}
        </View>

        <Pressable
          style={[styles.createBtn, { backgroundColor: valid ? color : colors.border }]}
          onPress={handleCreate}
          disabled={!valid}
        >
          <Text style={styles.createBtnText}>Create Habit</Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: 24, paddingBottom: 48 },
  heading: { fontSize: 28, fontWeight: '800', marginBottom: 24 },
  label: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    marginBottom: 10,
    marginTop: 20,
  },
  input: {
    borderRadius: 12,
    borderWidth: 1.5,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
  },
  iconGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  iconOption: {
    width: 52,
    height: 52,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
  },
  iconEmoji: { fontSize: 26 },
  colorRow: { flexDirection: 'row', gap: 12, flexWrap: 'wrap' },
  colorDot: { width: 36, height: 36, borderRadius: 18 },
  colorDotSelected: { borderWidth: 3, borderColor: '#fff', transform: [{ scale: 1.2 }] },
  typeRow: { flexDirection: 'row', gap: 12 },
  typeBtn: { flex: 1, paddingVertical: 14, paddingHorizontal: 12, borderRadius: 14, gap: 4 },
  typeBtnText: { fontSize: 14, fontWeight: '700' },
  typeDesc: { fontSize: 11 },
  counterSection: { marginTop: 4 },
  counter: { flexDirection: 'row', alignItems: 'center', gap: 20 },
  counterBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
  },
  counterBtnText: { fontSize: 22, fontWeight: '600' },
  counterNum: { fontSize: 28, fontWeight: '800', minWidth: 40, textAlign: 'center' },
  reminderCard: {
    marginTop: 20,
    borderRadius: 16,
    borderWidth: 1.5,
    overflow: 'hidden',
  },
  reminderHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
  },
  reminderHeaderLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  reminderBell: { fontSize: 24 },
  reminderTitle: { fontSize: 16, fontWeight: '700' },
  reminderSub: { fontSize: 13, marginTop: 2 },
  wheelWrapper: { paddingHorizontal: 16, paddingBottom: 16, gap: 10 },
  wheelLabel: { fontSize: 13, fontWeight: '500' },
  createBtn: { marginTop: 28, paddingVertical: 18, borderRadius: 16, alignItems: 'center' },
  createBtnText: { color: '#fff', fontSize: 17, fontWeight: '700' },
});
