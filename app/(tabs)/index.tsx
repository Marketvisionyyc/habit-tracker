import React, { useEffect, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { Colors, Palette } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useApp } from '@/store';
import { Todo } from '@/store/types';
import { HabitCard } from '@/components/habit-card';
import { CelebrationOverlay } from '@/components/celebration-overlay';
import { AllDoneOverlay } from '@/components/all-done-overlay';
import { TimeWheelPicker } from '@/components/time-wheel-picker';
import { ReminderTime } from '@/store/types';

const DEFAULT_REMINDER: ReminderTime = { hour: 9, minute: 0, isAM: true };

function greeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

function formatDate(): string {
  return new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
}

type AppColors = { text: string; surface: string; border: string; subtext: string };

function TodoItem({
  todo,
  colors,
  onToggle,
  onDelete,
}: {
  todo: Todo;
  colors: AppColors;
  onToggle: () => void;
  onDelete: () => void;
}) {
  return (
    <View style={[todoStyles.item, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <Pressable
        onPress={onToggle}
        style={[
          todoStyles.check,
          {
            borderColor: todo.done ? Palette.success : colors.border,
            backgroundColor: todo.done ? Palette.success : 'transparent',
          },
        ]}
      >
        {todo.done && <Text style={todoStyles.checkMark}>✓</Text>}
      </Pressable>
      <View style={{ flex: 1 }}>
        <Text
          style={[
            todoStyles.text,
            { color: colors.text, textDecorationLine: todo.done ? 'line-through' : 'none', opacity: todo.done ? 0.45 : 1 },
          ]}
        >
          {todo.text}
        </Text>
        {todo.reminderTime && (
          <Text style={[todoStyles.reminder, { color: colors.subtext }]}>
            🔔 {todo.reminderTime.hour}:{String(todo.reminderTime.minute).padStart(2, '0')}{' '}
            {todo.reminderTime.isAM ? 'AM' : 'PM'}
          </Text>
        )}
      </View>
      <Pressable onPress={onDelete} hitSlop={10} style={todoStyles.deleteBtn}>
        <Text style={[todoStyles.deleteText, { color: colors.subtext }]}>×</Text>
      </Pressable>
    </View>
  );
}

export default function TodayScreen() {
  const scheme = useColorScheme() ?? 'light';
  const colors = Colors[scheme];
  const router = useRouter();
  const { habits, todos, logHabit, getTodayLog, getStreak, getActive, getChallengeDay, isChallengeDone, addTodo, toggleTodo, deleteTodo } = useApp();

  const [celebrating, setCelebrating] = useState(false);
  const [celebrationMsg, setCelebrationMsg] = useState('');
  const [showAllDone, setShowAllDone] = useState(false);

  // Track allDone transitions to only fire the overlay once per session
  const wasAllDone = useRef(false);

  const [showAddTodo, setShowAddTodo] = useState(false);
  const [todoText, setTodoText] = useState('');
  const [reminderOn, setReminderOn] = useState(false);
  const [reminderTime, setReminderTime] = useState<ReminderTime>(DEFAULT_REMINDER);

  const streak = getStreak();
  const activeChallenge = getActive();
  const challengeDay = activeChallenge ? getChallengeDay(activeChallenge) : 0;
  const challengeDone = activeChallenge ? isChallengeDone(activeChallenge) : false;

  const completedToday = habits.filter(h => {
    const log = getTodayLog(h.id);
    return !!log && log.count >= h.targetCount;
  }).length;
  const allDoneToday = habits.length > 0 && completedToday === habits.length;

  useEffect(() => {
    if (allDoneToday && !wasAllDone.current) {
      setShowAllDone(true);
    }
    wasAllDone.current = allDoneToday;
  }, [allDoneToday]);

  async function handleLog(habitId: string) {
    const { wasCompleted } = await logHabit(habitId);
    if (wasCompleted) {
      const habit = habits.find(h => h.id === habitId);
      setCelebrationMsg(`${habit?.icon ?? '✨'} Habit done!`);
      setCelebrating(true);

      if (activeChallenge && !activeChallenge.rewardClaimed) {
        const done = isChallengeDone(activeChallenge);
        if (done) {
          setTimeout(() => {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            router.push({ pathname: '/challenge-complete' as any, params: { id: activeChallenge.id } });
          }, 1800);
        }
      }
    }
  }

  async function handleAddTodo() {
    const text = todoText.trim();
    if (!text) return;
    if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (reminderOn) {
      await addTodo(text, reminderTime.hour, reminderTime.minute, reminderTime.isAM);
    } else {
      await addTodo(text);
    }
    setTodoText('');
    setReminderOn(false);
    setReminderTime(DEFAULT_REMINDER);
    setShowAddTodo(false);
  }

  const reminderLabel = `${reminderTime.hour}:${String(reminderTime.minute).padStart(2, '0')} ${reminderTime.isAM ? 'AM' : 'PM'}`;

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: colors.background }]}>
      <CelebrationOverlay
        visible={celebrating}
        message={celebrationMsg}
        onDone={() => setCelebrating(false)}
      />
      <AllDoneOverlay
        visible={showAllDone}
        onDone={() => setShowAllDone(false)}
      />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={[styles.greet, { color: colors.subtext }]}>{greeting()}</Text>
            <Text style={[styles.date, { color: colors.text }]}>{formatDate()}</Text>
          </View>
          {streak > 0 && (
            <View style={[styles.streakBadge, { backgroundColor: `${Palette.warning}22` }]}>
              <Text style={styles.streakFire}>🔥</Text>
              <Text style={[styles.streakNum, { color: Palette.warning }]}>{streak}</Text>
            </View>
          )}
        </View>

        {/* Challenge card */}
        {activeChallenge && !activeChallenge.rewardClaimed && (
          <Pressable
            onPress={() =>
              challengeDone
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                ? router.push({ pathname: '/challenge-complete' as any, params: { id: activeChallenge.id } })
                : undefined
            }
            style={[styles.challengeCard, { borderColor: Palette.primary }]}
          >
            <View style={styles.challengeHeader}>
              <Text style={styles.challengeTitle}>🏆 {activeChallenge.name}</Text>
              <Text style={[styles.challengeDay, { color: Palette.primaryLight }]}>
                Day {challengeDay}/{activeChallenge.durationDays}
              </Text>
            </View>
            <View style={[styles.progressTrack, { backgroundColor: colors.border }]}>
              <View
                style={[
                  styles.progressFill,
                  {
                    width: `${(challengeDay / activeChallenge.durationDays) * 100}%`,
                    backgroundColor: challengeDone ? Palette.success : Palette.primary,
                  },
                ]}
              />
            </View>
            {challengeDone && (
              <Text style={[styles.challengeDoneText, { color: Palette.success }]}>
                ✓ Complete — tap to claim reward!
              </Text>
            )}
          </Pressable>
        )}

        {/* All done banner (subtle, shown when overlay is dismissed) */}
        {allDoneToday && !showAllDone && (
          <View style={[styles.allDoneBanner, { backgroundColor: `${Palette.success}18` }]}>
            <Text style={styles.allDoneText}>🎉 All habits done for today!</Text>
          </View>
        )}

        {/* Habits */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.subtext }]}>
            TODAY'S HABITS
            {habits.length > 0 && (
              <Text style={{ color: colors.subtext }}>{'  '}{completedToday}/{habits.length}</Text>
            )}
          </Text>

          {habits.length === 0 ? (
            <View style={[styles.emptyCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Text style={styles.emptyEmoji}>🌱</Text>
              <Text style={[styles.emptyTitle, { color: colors.text }]}>No habits yet</Text>
              <Text style={[styles.emptySub, { color: colors.subtext }]}>Add your first habit to get started</Text>
            </View>
          ) : (
            habits.map(habit => (
              <HabitCard
                key={habit.id}
                habit={habit}
                log={getTodayLog(habit.id)}
                onPress={() => handleLog(habit.id)}
                onCelebrate={() => {}}
              />
            ))
          )}
        </View>

        {/* Add habit button */}
        <Pressable
          style={[styles.addBtn, { borderColor: Palette.primary }]}
          onPress={() => {
            if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            router.push('/create-habit' as any);
          }}
        >
          <Text style={[styles.addBtnText, { color: Palette.primary }]}>+ Add Habit</Text>
        </Pressable>

        {/* ── TASKS ── */}
        <View style={[styles.section, { marginTop: 28 }]}>
          <View style={styles.taskHeader}>
            <Text style={[styles.sectionTitle, { color: colors.subtext }]}>
              TASKS
              {todos.length > 0 && (
                <Text style={{ color: colors.subtext }}>
                  {'  '}{todos.filter(t => t.done).length}/{todos.length}
                </Text>
              )}
            </Text>
            <Pressable
              onPress={() => setShowAddTodo(true)}
              style={[styles.addTaskBtn, { backgroundColor: `${Palette.primary}18` }]}
            >
              <Text style={[styles.addTaskBtnText, { color: Palette.primaryLight }]}>+ Add</Text>
            </Pressable>
          </View>

          {todos.length === 0 ? (
            <Pressable
              onPress={() => setShowAddTodo(true)}
              style={[styles.todoEmpty, { backgroundColor: colors.surface, borderColor: colors.border }]}
            >
              <Text style={[styles.todoEmptyText, { color: colors.subtext }]}>
                📋 No tasks yet — tap to add one
              </Text>
            </Pressable>
          ) : (
            <View style={styles.todoList}>
              {todos.map(todo => (
                <TodoItem
                  key={todo.id}
                  todo={todo}
                  colors={colors}
                  onToggle={async () => {
                    if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    await toggleTodo(todo.id);
                  }}
                  onDelete={async () => {
                    if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    await deleteTodo(todo.id);
                  }}
                />
              ))}
            </View>
          )}
        </View>
      </ScrollView>

      {/* Add Todo Modal */}
      <Modal visible={showAddTodo} transparent animationType="slide" onRequestClose={() => setShowAddTodo(false)}>
        <KeyboardAvoidingView
          style={styles.modalWrap}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <Pressable style={styles.modalBackdrop} onPress={() => setShowAddTodo(false)} />
          <View style={[styles.sheet, { backgroundColor: colors.surface }]}>
            <View style={styles.sheetHandle} />
            <Text style={[styles.sheetTitle, { color: colors.text }]}>New Task</Text>

            <TextInput
              style={[styles.todoInput, { backgroundColor: colors.card, color: colors.text, borderColor: colors.border }]}
              placeholder="What do you need to do?"
              placeholderTextColor={colors.subtext}
              value={todoText}
              onChangeText={setTodoText}
              autoFocus
              returnKeyType="done"
              onSubmitEditing={handleAddTodo}
            />

            <View style={[styles.reminderRow, { borderTopColor: colors.border }]}>
              <View style={styles.reminderLeft}>
                <Text style={styles.reminderBell}>🔔</Text>
                <View>
                  <Text style={[styles.reminderTitle, { color: colors.text }]}>Reminder</Text>
                  <Text style={[styles.reminderSub, { color: colors.subtext }]}>
                    {reminderOn ? reminderLabel : 'Off'}
                  </Text>
                </View>
              </View>
              <Switch
                value={reminderOn}
                onValueChange={setReminderOn}
                trackColor={{ false: colors.border, true: `${Palette.primary}88` }}
                thumbColor={reminderOn ? Palette.primary : colors.subtext}
              />
            </View>

            {reminderOn && (
              <TimeWheelPicker
                value={reminderTime}
                onChange={setReminderTime}
                textColor={colors.text}
                subColor={colors.subtext}
                surfaceColor={colors.card}
                primaryColor={Palette.primary}
              />
            )}

            <Pressable
              style={[styles.addTaskConfirm, { backgroundColor: todoText.trim() ? Palette.primary : colors.border }]}
              onPress={handleAddTodo}
              disabled={!todoText.trim()}
            >
              <Text style={styles.addTaskConfirmText}>Add Task</Text>
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const todoStyles = StyleSheet.create({
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    borderWidth: 1,
    padding: 14,
    gap: 12,
    marginBottom: 8,
  },
  check: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkMark: { color: '#fff', fontSize: 13, fontWeight: '800' },
  text: { fontSize: 15, fontWeight: '500' },
  reminder: { fontSize: 12, marginTop: 2 },
  deleteBtn: { padding: 4 },
  deleteText: { fontSize: 22, fontWeight: '300', lineHeight: 22 },
});

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: 20, paddingBottom: 48 },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 20,
    marginTop: 8,
  },
  greet: { fontSize: 14, fontWeight: '500', marginBottom: 2 },
  date: { fontSize: 22, fontWeight: '800' },
  streakBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 4,
  },
  streakFire: { fontSize: 18 },
  streakNum: { fontSize: 20, fontWeight: '800' },

  challengeCard: {
    borderWidth: 1.5,
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    backgroundColor: 'rgba(124, 58, 237, 0.08)',
    gap: 10,
  },
  challengeHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  challengeTitle: { fontSize: 15, fontWeight: '700', color: '#ECEDEE' },
  challengeDay: { fontSize: 13, fontWeight: '600' },
  progressTrack: { height: 6, borderRadius: 3, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 3 },
  challengeDoneText: { fontSize: 13, fontWeight: '600' },

  allDoneBanner: {
    borderRadius: 12,
    padding: 14,
    alignItems: 'center',
    marginBottom: 16,
  },
  allDoneText: { fontSize: 15, fontWeight: '700', color: Palette.success },

  section: { gap: 0 },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    marginBottom: 12,
  },
  emptyCard: {
    borderRadius: 16,
    borderWidth: 1.5,
    padding: 32,
    alignItems: 'center',
    gap: 8,
    borderStyle: 'dashed',
  },
  emptyEmoji: { fontSize: 40, marginBottom: 8 },
  emptyTitle: { fontSize: 17, fontWeight: '700' },
  emptySub: { fontSize: 14, textAlign: 'center' },

  addBtn: {
    marginTop: 16,
    borderWidth: 1.5,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    borderStyle: 'dashed',
  },
  addBtnText: { fontSize: 16, fontWeight: '600' },

  taskHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  addTaskBtn: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 20 },
  addTaskBtnText: { fontSize: 14, fontWeight: '700' },
  todoEmpty: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 18,
    alignItems: 'center',
    borderStyle: 'dashed',
  },
  todoEmptyText: { fontSize: 14 },
  todoList: { gap: 0 },

  // Modal
  modalWrap: { flex: 1, justifyContent: 'flex-end' },
  modalBackdrop: { flex: 1 },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    gap: 16,
    paddingBottom: Platform.OS === 'ios' ? 48 : 32,
  },
  sheetHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#3D3D54',
    alignSelf: 'center',
    marginBottom: 4,
  },
  sheetTitle: { fontSize: 20, fontWeight: '800' },
  todoInput: {
    borderRadius: 12,
    borderWidth: 1.5,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
  },
  reminderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 12,
    borderTopWidth: 1,
  },
  reminderLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  reminderBell: { fontSize: 22 },
  reminderTitle: { fontSize: 15, fontWeight: '700' },
  reminderSub: { fontSize: 12, marginTop: 1 },
  addTaskConfirm: { paddingVertical: 16, borderRadius: 14, alignItems: 'center' },
  addTaskConfirmText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});
