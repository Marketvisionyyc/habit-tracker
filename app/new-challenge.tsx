import React, { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { Colors, Palette } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useApp } from '@/store';

const DURATIONS = [
  { days: 7,  label: '7 Days',  desc: 'One solid week' },
  { days: 14, label: '14 Days', desc: 'Two weeks strong' },
  { days: 30, label: '30 Days', desc: 'Full month grind' },
];

export default function NewChallengeScreen() {
  const scheme = useColorScheme() ?? 'light';
  const colors = Colors[scheme];
  const router = useRouter();
  const { habits, startChallenge } = useApp();

  const [selectedHabits, setSelectedHabits] = useState<string[]>([]);
  const [duration, setDuration] = useState(7);

  function toggleHabit(id: string) {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedHabits(prev =>
      prev.includes(id) ? prev.filter(h => h !== id) : [...prev, id]
    );
  }

  async function handleStart() {
    if (selectedHabits.length === 0) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    const today = new Date().toISOString().split('T')[0];
    const name = `${duration}-Day Challenge`;
    await startChallenge({ name, durationDays: duration, habitIds: selectedHabits, startDate: today });
    router.back();
  }

  const canStart = selectedHabits.length > 0;

  return (
    <ScrollView
      style={[styles.root, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
    >
      <Text style={[styles.heading, { color: colors.text }]}>New Challenge</Text>

      {/* Habits */}
      <Text style={[styles.label, { color: colors.subtext }]}>Choose habits to track</Text>
      {habits.length === 0 ? (
        <View style={[styles.emptyCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={styles.emptyEmoji}>🌱</Text>
          <Text style={[styles.emptyText, { color: colors.subtext }]}>
            Add some habits first before creating a challenge.
          </Text>
        </View>
      ) : (
        <View style={styles.habitList}>
          {habits.map(habit => {
            const sel = selectedHabits.includes(habit.id);
            return (
              <Pressable
                key={habit.id}
                onPress={() => toggleHabit(habit.id)}
                style={[
                  styles.habitRow,
                  {
                    backgroundColor: sel ? `${habit.color}18` : colors.surface,
                    borderColor: sel ? habit.color : colors.border,
                  },
                ]}
              >
                <View style={[styles.habitIconCircle, { backgroundColor: `${habit.color}22` }]}>
                  <Text style={styles.habitEmoji}>{habit.icon}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.habitName, { color: colors.text }]}>{habit.name}</Text>
                  <Text style={[styles.habitSub, { color: colors.subtext }]}>
                    {habit.type === 'volume' ? `${habit.targetCount}× per day` : 'Once daily'}
                  </Text>
                </View>
                <View
                  style={[
                    styles.checkbox,
                    { borderColor: sel ? habit.color : colors.border, backgroundColor: sel ? habit.color : 'transparent' },
                  ]}
                >
                  {sel && <Text style={styles.checkmark}>✓</Text>}
                </View>
              </Pressable>
            );
          })}
        </View>
      )}

      {/* Duration */}
      <Text style={[styles.label, { color: colors.subtext }]}>Duration</Text>
      <View style={styles.durationRow}>
        {DURATIONS.map(d => (
          <Pressable
            key={d.days}
            onPress={() => {
              setDuration(d.days);
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            }}
            style={[
              styles.durationBtn,
              {
                backgroundColor: duration === d.days ? Palette.primary : colors.surface,
                borderColor: duration === d.days ? Palette.primary : colors.border,
              },
            ]}
          >
            <Text style={[styles.durationLabel, { color: duration === d.days ? '#fff' : colors.text }]}>
              {d.label}
            </Text>
            <Text style={[styles.durationDesc, { color: duration === d.days ? 'rgba(255,255,255,0.75)' : colors.subtext }]}>
              {d.desc}
            </Text>
          </Pressable>
        ))}
      </View>

      {/* Preview */}
      {canStart && (
        <View style={[styles.preview, { backgroundColor: `${Palette.primary}12`, borderColor: `${Palette.primary}40` }]}>
          <Text style={[styles.previewTitle, { color: Palette.primaryLight }]}>
            🏆 {duration}-Day Challenge
          </Text>
          <Text style={[styles.previewSub, { color: colors.subtext }]}>
            {selectedHabits.length} habit{selectedHabits.length !== 1 ? 's' : ''} ·{' '}
            {duration} days · ends{' '}
            {(() => {
              const d = new Date();
              d.setDate(d.getDate() + duration - 1);
              return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
            })()}
          </Text>
        </View>
      )}

      <Pressable
        style={[styles.startBtn, { backgroundColor: canStart ? Palette.primary : colors.border }]}
        onPress={handleStart}
        disabled={!canStart}
      >
        <Text style={styles.startBtnText}>Start Challenge 🚀</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: 24, paddingBottom: 48 },
  heading: { fontSize: 28, fontWeight: '800', marginBottom: 24 },
  label: { fontSize: 11, fontWeight: '700', letterSpacing: 1.2, textTransform: 'uppercase', marginBottom: 12, marginTop: 20 },
  emptyCard: { borderRadius: 16, borderWidth: 1, padding: 24, alignItems: 'center', gap: 8 },
  emptyEmoji: { fontSize: 36 },
  emptyText: { fontSize: 14, textAlign: 'center' },
  habitList: { gap: 10 },
  habitRow: { flexDirection: 'row', alignItems: 'center', borderRadius: 14, borderWidth: 1.5, padding: 14, gap: 12 },
  habitIconCircle: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  habitEmoji: { fontSize: 22 },
  habitName: { fontSize: 15, fontWeight: '700' },
  habitSub: { fontSize: 12, marginTop: 1 },
  checkbox: { width: 26, height: 26, borderRadius: 13, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  checkmark: { color: '#fff', fontSize: 13, fontWeight: '800' },
  durationRow: { gap: 10 },
  durationBtn: { borderRadius: 14, borderWidth: 1.5, padding: 16, gap: 4 },
  durationLabel: { fontSize: 16, fontWeight: '700' },
  durationDesc: { fontSize: 12 },
  preview: { marginTop: 20, borderRadius: 14, borderWidth: 1, padding: 16, gap: 4 },
  previewTitle: { fontSize: 16, fontWeight: '700' },
  previewSub: { fontSize: 13 },
  startBtn: { marginTop: 24, paddingVertical: 18, borderRadius: 16, alignItems: 'center' },
  startBtnText: { color: '#fff', fontSize: 17, fontWeight: '700' },
});
