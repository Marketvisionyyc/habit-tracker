import React, { useRef, useState } from 'react';
import {
  Animated,
  Dimensions,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { Palette } from '@/constants/theme';
import { useApp } from '@/store';
import { requestNotificationPermission, scheduleHabitReminders } from '@/hooks/use-notifications';

const { width: W } = Dimensions.get('window');

interface Preset {
  name: string;
  icon: string;
  color: string;
  type: 'daily' | 'volume';
  targetCount: number;
  hint: string;
}

const PRESETS: Preset[] = [
  { name: 'Drink Water',         icon: '💧', color: '#3B82F6', type: 'volume', targetCount: 8,  hint: '8 glasses / day' },
  { name: 'Eat Healthy',         icon: '🥗', color: '#10B981', type: 'volume', targetCount: 3,  hint: '3 healthy meals' },
  { name: 'Morning Run',         icon: '🏃', color: '#F97316', type: 'daily',  targetCount: 1,  hint: 'Every morning' },
  { name: 'Read 30 Min',         icon: '📚', color: '#7C3AED', type: 'daily',  targetCount: 1,  hint: '30 min daily' },
  { name: 'Meditate',            icon: '🧘', color: '#EC4899', type: 'daily',  targetCount: 1,  hint: 'Daily mindfulness' },
  { name: 'Workout',             icon: '🏋️', color: '#EF4444', type: 'daily',  targetCount: 1,  hint: 'Exercise session' },
  { name: 'Sleep 8 Hours',       icon: '😴', color: '#06B6D4', type: 'daily',  targetCount: 1,  hint: 'Full night rest' },
  { name: 'Gratitude Journal',   icon: '❤️', color: '#F59E0B', type: 'daily',  targetCount: 1,  hint: 'Daily reflection' },
  { name: 'Limit Social Media',  icon: '📵', color: '#8B5CF6', type: 'daily',  targetCount: 1,  hint: 'Max 1 hr screens' },
  { name: 'Walk 10k Steps',      icon: '🚶', color: '#84CC16', type: 'daily',  targetCount: 1,  hint: '10,000 steps/day' },
  { name: 'Cold Shower',         icon: '❄️', color: '#38BDF8', type: 'daily',  targetCount: 1,  hint: 'Energize your day' },
  { name: 'Journal',             icon: '📝', color: '#A78BFA', type: 'daily',  targetCount: 1,  hint: 'Write daily thoughts' },
  { name: 'Take Vitamins',       icon: '💊', color: '#34D399', type: 'daily',  targetCount: 1,  hint: 'Daily supplements' },
  { name: 'No Junk Food',        icon: '🌿', color: '#22C55E', type: 'daily',  targetCount: 1,  hint: 'Eat clean today' },
  { name: 'Learn Something New', icon: '💻', color: '#0EA5E9', type: 'daily',  targetCount: 1,  hint: '15 min study/day' },
  { name: 'Practice a Skill',    icon: '🎵', color: '#E879F9', type: 'daily',  targetCount: 1,  hint: 'Music, art, sport…' },
];

const DURATIONS = [
  { days: 3, label: '3 Days', emoji: '🌱', desc: 'Perfect start' },
  { days: 5, label: '5 Days', emoji: '⚡', desc: 'Build momentum' },
  { days: 7, label: '7 Days', emoji: '🔥', desc: 'Full week grind' },
];

export default function OnboardingScreen() {
  const router = useRouter();
  const { addHabits, startChallenge, completeOnboarding } = useApp();
  const [step, setStep] = useState(0);
  const [selected, setSelected] = useState<Preset[]>([]);
  const [duration, setDuration] = useState(7);
  const slideX = useRef(new Animated.Value(0)).current;

  function goTo(next: number) {
    if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Animated.timing(slideX, { toValue: -next * W, duration: 300, useNativeDriver: true }).start(
      () => setStep(next)
    );
  }

  function togglePreset(preset: Preset) {
    if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const idx = selected.findIndex(s => s.name === preset.name);
    if (idx >= 0) {
      setSelected(selected.filter((_, i) => i !== idx));
    } else {
      if (selected.length >= 3) return;
      setSelected([...selected, preset]);
    }
  }

  async function finish(withChallenge: boolean) {
    if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    const today = new Date().toISOString().split('T')[0];

    const created = await addHabits(
      selected.map(s => ({ name: s.name, icon: s.icon, color: s.color, type: s.type, targetCount: s.targetCount }))
    );

    if (withChallenge && created.length > 0) {
      await startChallenge({
        name: `${duration}-Day Kickoff`,
        durationDays: duration,
        habitIds: created.map(h => h.id),
        startDate: today,
      });
    }

    await completeOnboarding();
    const granted = await requestNotificationPermission();
    if (granted && created.length > 0) await scheduleHabitReminders(created);
    router.replace('/(tabs)');
  }

  return (
    <View style={styles.root}>
      <View style={styles.overflow}>
        <Animated.View style={[styles.slides, { transform: [{ translateX: slideX }] }]}>

          {/* ── SLIDE 0: Welcome ── */}
          <ScrollView style={styles.slide} contentContainerStyle={styles.slideContent} showsVerticalScrollIndicator={false}>
            <Text style={styles.bigEmoji}>🎯</Text>
            <Text style={styles.h1}>Build habits{'\n'}that actually{'\n'}stick.</Text>
            <Text style={styles.body}>
              Check in daily, celebrate streaks, and take on challenges — one rep at a time.
            </Text>
            <View style={styles.featureList}>
              {[
                ['✅', 'Daily check-ins with instant rewards'],
                ['🔥', 'Streaks that keep you coming back'],
                ['🏆', 'Challenges to push your limits'],
                ['📊', 'Progress you can actually see'],
              ].map(([icon, text]) => (
                <View key={text} style={styles.featureRow}>
                  <Text style={styles.featureIcon}>{icon}</Text>
                  <Text style={styles.featureText}>{text}</Text>
                </View>
              ))}
            </View>
            <View style={styles.btnRow}>
              <View style={{ flex: 1 }} />
              <Pressable style={[styles.primaryBtn, { backgroundColor: Palette.primary }]} onPress={() => goTo(1)}>
                <Text style={styles.primaryBtnText}>Get Started →</Text>
              </Pressable>
            </View>
          </ScrollView>

          {/* ── SLIDE 1: Pick Habits ── */}
          <ScrollView style={styles.slide} contentContainerStyle={styles.slideContent} showsVerticalScrollIndicator={false}>
            <Text style={styles.stepLabel}>STEP 1 OF 2</Text>
            <Text style={styles.h2}>Pick up to 3 habits{'\n'}to start with.</Text>
            <Text style={[styles.body, { marginBottom: 16 }]}>
              Don't overthink it — you can add more later.
            </Text>

            <View style={styles.presetGrid}>
              {PRESETS.map(preset => {
                const sel = selected.some(s => s.name === preset.name);
                const disabled = !sel && selected.length >= 3;
                return (
                  <Pressable
                    key={preset.name}
                    onPress={() => togglePreset(preset)}
                    disabled={disabled}
                    style={[
                      styles.presetRow,
                      {
                        borderColor: sel ? preset.color : '#2D2D44',
                        backgroundColor: sel ? `${preset.color}18` : '#1E1E2E',
                        opacity: disabled ? 0.4 : 1,
                      },
                    ]}
                  >
                    <Text style={styles.presetIcon}>{preset.icon}</Text>
                    <View style={styles.presetInfo}>
                      <Text style={styles.presetName}>{preset.name}</Text>
                      <Text style={styles.presetHint}>{preset.hint}</Text>
                    </View>
                    <View
                      style={[
                        styles.checkCircle,
                        {
                          borderColor: sel ? preset.color : '#3D3D54',
                          backgroundColor: sel ? preset.color : 'transparent',
                        },
                      ]}
                    >
                      {sel && <Text style={styles.checkText}>✓</Text>}
                    </View>
                  </Pressable>
                );
              })}
            </View>

            <Text style={styles.selCount}>
              {selected.length === 0 ? 'Select at least 1 to continue' : `${selected.length} / 3 selected`}
            </Text>

            <View style={styles.btnRow}>
              <Pressable style={styles.skipBtn} onPress={() => finish(false)}>
                <Text style={styles.skipBtnText}>Skip</Text>
              </Pressable>
              <Pressable
                style={[styles.primaryBtn, { backgroundColor: selected.length > 0 ? Palette.primary : '#2D2D44' }]}
                onPress={() => selected.length > 0 && goTo(2)}
                disabled={selected.length === 0}
              >
                <Text style={styles.primaryBtnText}>Continue →</Text>
              </Pressable>
            </View>
          </ScrollView>

          {/* ── SLIDE 2: Challenge ── */}
          <ScrollView style={styles.slide} contentContainerStyle={styles.slideContent} showsVerticalScrollIndicator={false}>
            <Text style={styles.stepLabel}>STEP 2 OF 2</Text>
            <Text style={styles.trophyBig}>🏆</Text>
            <Text style={styles.h2}>Challenge yourself!</Text>
            <Text style={[styles.body, { marginBottom: 20 }]}>
              Complete your habits every day for a streak. Pick how long:
            </Text>

            <View style={styles.durationGrid}>
              {DURATIONS.map(d => (
                <Pressable
                  key={d.days}
                  onPress={() => {
                    setDuration(d.days);
                    if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  }}
                  style={[
                    styles.durationBtn,
                    {
                      borderColor: duration === d.days ? Palette.primary : '#2D2D44',
                      backgroundColor: duration === d.days ? `${Palette.primary}20` : '#1E1E2E',
                    },
                  ]}
                >
                  <Text style={styles.durationEmoji}>{d.emoji}</Text>
                  <Text style={[styles.durationLabel, { color: duration === d.days ? Palette.primaryLight : '#ECEDEE' }]}>
                    {d.label}
                  </Text>
                  <Text style={styles.durationDesc}>{d.desc}</Text>
                </Pressable>
              ))}
            </View>

            {selected.length > 0 && (
              <View style={styles.habitPreview}>
                <Text style={styles.habitPreviewTitle}>YOUR HABITS</Text>
                {selected.map(s => (
                  <View key={s.name} style={styles.habitPreviewRow}>
                    <Text style={styles.habitPreviewIcon}>{s.icon}</Text>
                    <Text style={styles.habitPreviewName}>{s.name}</Text>
                  </View>
                ))}
              </View>
            )}

            <View style={styles.btnRow}>
              <Pressable style={styles.skipBtn} onPress={() => finish(false)}>
                <Text style={styles.skipBtnText}>Skip</Text>
              </Pressable>
              <Pressable
                style={[styles.primaryBtn, { backgroundColor: Palette.primary }]}
                onPress={() => finish(true)}
              >
                <Text style={styles.primaryBtnText}>Start Challenge 🚀</Text>
              </Pressable>
            </View>
          </ScrollView>

        </Animated.View>
      </View>

      {/* Step dots */}
      <View style={styles.dots}>
        {[0, 1, 2].map(i => (
          <View
            key={i}
            style={[
              styles.dot,
              { backgroundColor: i === step ? '#8B5CF6' : '#2D2D44' },
              i === step && { width: 24 },
            ]}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0A0A12' },
  overflow: { flex: 1, width: W, overflow: 'hidden' },
  slides: { flexDirection: 'row', width: W * 3, flex: 1 },
  slide: { width: W },
  slideContent: { paddingHorizontal: 24, paddingTop: 64, paddingBottom: 32 },

  bigEmoji: { fontSize: 72, marginBottom: 24 },
  trophyBig: { fontSize: 64, textAlign: 'center', marginBottom: 12 },
  stepLabel: { fontSize: 11, fontWeight: '700', letterSpacing: 1.5, color: '#8B5CF6', marginBottom: 14 },
  h1: { fontSize: 40, fontWeight: '900', color: '#ECEDEE', lineHeight: 48, marginBottom: 16 },
  h2: { fontSize: 28, fontWeight: '800', color: '#ECEDEE', lineHeight: 36, marginBottom: 10 },
  body: { fontSize: 15, color: '#9BA1A6', lineHeight: 22 },

  featureList: { gap: 12, marginBottom: 32, marginTop: 8 },
  featureRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  featureIcon: { fontSize: 20, width: 28 },
  featureText: { fontSize: 14, color: '#ECEDEE', flex: 1 },

  presetGrid: { gap: 8 },
  presetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 14,
    borderWidth: 1.5,
    padding: 14,
    gap: 12,
  },
  presetIcon: { fontSize: 26, width: 34 },
  presetInfo: { flex: 1 },
  presetName: { fontSize: 15, fontWeight: '700', color: '#ECEDEE' },
  presetHint: { fontSize: 12, color: '#9BA1A6', marginTop: 1 },
  checkCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkText: { color: '#fff', fontSize: 13, fontWeight: '800' },
  selCount: { fontSize: 13, color: '#9BA1A6', textAlign: 'center', marginTop: 12 },

  durationGrid: { flexDirection: 'row', gap: 10, marginBottom: 20 },
  durationBtn: {
    flex: 1,
    borderRadius: 16,
    borderWidth: 1.5,
    padding: 14,
    alignItems: 'center',
    gap: 4,
  },
  durationEmoji: { fontSize: 26 },
  durationLabel: { fontSize: 14, fontWeight: '800' },
  durationDesc: { fontSize: 11, color: '#9BA1A6' },

  habitPreview: {
    backgroundColor: '#1E1E2E',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#2D2D44',
    padding: 14,
    gap: 10,
    marginBottom: 8,
  },
  habitPreviewTitle: { fontSize: 10, fontWeight: '700', letterSpacing: 1.2, color: '#9BA1A6' },
  habitPreviewRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  habitPreviewIcon: { fontSize: 20 },
  habitPreviewName: { fontSize: 14, fontWeight: '600', color: '#ECEDEE' },

  btnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    marginTop: 20,
    gap: 12,
  },
  primaryBtn: { paddingVertical: 14, paddingHorizontal: 24, borderRadius: 14, alignItems: 'center' },
  primaryBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  skipBtn: { paddingVertical: 14, paddingHorizontal: 16 },
  skipBtnText: { color: '#9BA1A6', fontSize: 15, fontWeight: '600' },

  dots: { flexDirection: 'row', justifyContent: 'center', gap: 8, paddingBottom: 40 },
  dot: { height: 8, width: 8, borderRadius: 4 },
});
