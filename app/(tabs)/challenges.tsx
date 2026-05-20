import React, { useMemo } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { Colors, Palette } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useApp } from '@/store';
import { Challenge } from '@/store/types';

function todayStr() {
  return new Date().toISOString().split('T')[0];
}

type DayStatus = 'done' | 'partial' | 'missed' | 'future' | 'today';

function useDayCells(challenge: Challenge) {
  const { habits, logs } = useApp();
  const today = todayStr();

  return useMemo(() => {
    return Array.from({ length: challenge.durationDays }, (_, i) => {
      const d = new Date(challenge.startDate + 'T00:00:00');
      d.setDate(d.getDate() + i);
      const dateStr = d.toISOString().split('T')[0];

      if (dateStr > today) return { day: i + 1, dateStr, status: 'future' as DayStatus };

      const habitResults = challenge.habitIds.map(habitId => {
        const habit = habits.find(h => h.id === habitId);
        if (!habit) return { done: false, any: false };
        const log = logs.find(l => l.habitId === habitId && l.date === dateStr);
        const done = !!log && log.count >= habit.targetCount;
        const any = !!log && log.count > 0;
        return { done, any };
      });

      const allDone = habitResults.every(r => r.done);
      const anyDone = habitResults.some(r => r.any);

      const status: DayStatus =
        dateStr === today ? (allDone ? 'done' : anyDone ? 'today' : 'today')
        : allDone ? 'done'
        : anyDone ? 'partial'
        : 'missed';

      return { day: i + 1, dateStr, status };
    });
  }, [challenge, habits, logs, today]);
}

function DayCellDot({ status }: { status: DayStatus }) {
  const base = { width: 28, height: 28, borderRadius: 14 };
  if (status === 'done') {
    return <View style={[base, { backgroundColor: Palette.success }]}><Text style={styles.dotCheck}>✓</Text></View>;
  }
  if (status === 'partial' || status === 'today') {
    return (
      <View style={[base, { borderWidth: 2, borderColor: Palette.warning, overflow: 'hidden' }]}>
        <View style={{ position: 'absolute', left: 0, top: 0, width: '50%', height: '100%', backgroundColor: Palette.warning }} />
      </View>
    );
  }
  if (status === 'missed') {
    return <View style={[base, { borderWidth: 2, borderColor: '#4B4B6A', backgroundColor: 'transparent' }]} />;
  }
  return <View style={[base, { borderWidth: 2, borderColor: '#2D2D44', backgroundColor: 'transparent' }]} />;
}

function ChallengeCard({ challenge }: { challenge: Challenge }) {
  const scheme = useColorScheme() ?? 'light';
  const colors = Colors[scheme];
  const { habits, isChallengeDone, claimReward } = useApp();
  const router = useRouter();
  const cells = useDayCells(challenge);
  const today = todayStr();

  const dayNum = useMemo(() => {
    const start = new Date(challenge.startDate + 'T00:00:00');
    const now = new Date();
    return Math.min(Math.floor((now.getTime() - start.getTime()) / 86400000) + 1, challenge.durationDays);
  }, [challenge]);

  const doneDays = cells.filter(c => c.status === 'done').length;
  const progress = doneDays / challenge.durationDays;
  const isDone = isChallengeDone(challenge);
  const challengeHabits = habits.filter(h => challenge.habitIds.includes(h.id));

  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: isDone ? Palette.success : colors.border }]}>
      <View style={styles.cardHeader}>
        <Text style={styles.cardTrophy}>{isDone ? '🏆' : '⚡'}</Text>
        <View style={{ flex: 1 }}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>{challenge.name}</Text>
          <Text style={[styles.cardSub, { color: colors.subtext }]}>
            Day {dayNum} / {challenge.durationDays} · {doneDays} days complete
          </Text>
        </View>
      </View>

      {/* Habit chips */}
      <View style={styles.chipRow}>
        {challengeHabits.map(h => (
          <View key={h.id} style={[styles.chip, { backgroundColor: `${h.color}22` }]}>
            <Text style={styles.chipText}>{h.icon} {h.name}</Text>
          </View>
        ))}
      </View>

      {/* Progress bar */}
      <View style={[styles.progressTrack, { backgroundColor: colors.border }]}>
        <View style={[styles.progressFill, {
          width: `${progress * 100}%`,
          backgroundColor: isDone ? Palette.success : Palette.primary,
        }]} />
      </View>

      {/* Day dots */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.dotsScroll}>
        <View style={styles.dotsRow}>
          {cells.map((cell, i) => (
            <View key={i} style={styles.dotCol}>
              <DayCellDot status={cell.status} />
              <Text style={[styles.dotLabel, { color: colors.subtext }]}>{cell.day}</Text>
            </View>
          ))}
        </View>
      </ScrollView>

      {isDone && !challenge.rewardClaimed && (
        <Pressable
          style={[styles.claimBtn, { backgroundColor: Palette.success }]}
          onPress={() => {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            router.push({ pathname: '/challenge-complete' as any, params: { id: challenge.id } });
          }}
        >
          <Text style={styles.claimBtnText}>🎉 Claim Your Reward!</Text>
        </Pressable>
      )}
    </View>
  );
}

export default function ChallengesScreen() {
  const scheme = useColorScheme() ?? 'light';
  const colors = Colors[scheme];
  const router = useRouter();
  const { challenges, habits } = useApp();

  const active = challenges.filter(c => !c.rewardClaimed);
  const completed = challenges.filter(c => c.rewardClaimed);

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.pageHeader}>
          <Text style={[styles.pageTitle, { color: colors.text }]}>Challenges</Text>
          <Pressable
            style={[styles.newBtn, { backgroundColor: Palette.primary }]}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              router.push('/new-challenge' as any);
            }}
          >
            <Text style={styles.newBtnText}>+ New</Text>
          </Pressable>
        </View>

        {active.length === 0 && completed.length === 0 ? (
          <View style={[styles.emptyState, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={styles.emptyEmoji}>🏆</Text>
            <Text style={[styles.emptyTitle, { color: colors.text }]}>No challenges yet</Text>
            <Text style={[styles.emptySub, { color: colors.subtext }]}>
              {habits.length === 0
                ? 'Add some habits first, then come back to create a challenge.'
                : 'Challenge yourself to complete habits for 7, 14, or 30 days straight.'}
            </Text>
            {habits.length > 0 && (
              <Pressable
                style={[styles.emptyBtn, { backgroundColor: Palette.primary }]}
                onPress={() => router.push('/new-challenge' as any)}
              >
                <Text style={styles.emptyBtnText}>Start a Challenge</Text>
              </Pressable>
            )}
          </View>
        ) : (
          <>
            {active.length > 0 && (
              <>
                <Text style={[styles.sectionTitle, { color: colors.subtext }]}>Active</Text>
                {active.map(c => <ChallengeCard key={c.id} challenge={c} />)}
              </>
            )}

            {completed.length > 0 && (
              <>
                <Text style={[styles.sectionTitle, { color: colors.subtext }]}>Completed</Text>
                {completed.map(c => (
                  <View key={c.id} style={[styles.completedCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                    <Text style={styles.completedTrophy}>🏆</Text>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.completedName, { color: colors.text }]}>{c.name}</Text>
                      <Text style={[styles.completedSub, { color: colors.subtext }]}>
                        {c.durationDays} days · Completed
                      </Text>
                    </View>
                    <Text style={[styles.completedBadge, { color: Palette.success }]}>✓ Done</Text>
                  </View>
                ))}
              </>
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: 20, paddingBottom: 40 },
  pageHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, marginTop: 8 },
  pageTitle: { fontSize: 28, fontWeight: '800' },
  newBtn: { paddingHorizontal: 18, paddingVertical: 10, borderRadius: 20 },
  newBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  sectionTitle: { fontSize: 11, fontWeight: '700', letterSpacing: 1.2, textTransform: 'uppercase', marginBottom: 12, marginTop: 4 },

  card: { borderRadius: 18, borderWidth: 1.5, padding: 18, marginBottom: 16, gap: 14 },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  cardTrophy: { fontSize: 28 },
  cardTitle: { fontSize: 17, fontWeight: '800' },
  cardSub: { fontSize: 13, marginTop: 2 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20 },
  chipText: { fontSize: 13, fontWeight: '600', color: '#ECEDEE' },
  progressTrack: { height: 6, borderRadius: 3, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 3 },
  dotsScroll: { marginHorizontal: -4 },
  dotsRow: { flexDirection: 'row', gap: 8, paddingHorizontal: 4, paddingVertical: 4 },
  dotCol: { alignItems: 'center', gap: 4, minWidth: 28 },
  dotCheck: { color: '#fff', fontSize: 14, fontWeight: '800', textAlign: 'center', lineHeight: 28 },
  dotLabel: { fontSize: 10, fontWeight: '600' },
  claimBtn: { paddingVertical: 14, borderRadius: 14, alignItems: 'center' },
  claimBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },

  completedCard: { flexDirection: 'row', alignItems: 'center', borderRadius: 14, borderWidth: 1, padding: 16, gap: 12, marginBottom: 10 },
  completedTrophy: { fontSize: 24 },
  completedName: { fontSize: 15, fontWeight: '700' },
  completedSub: { fontSize: 12, marginTop: 1 },
  completedBadge: { fontSize: 13, fontWeight: '700' },

  emptyState: { borderRadius: 16, borderWidth: 1, padding: 40, alignItems: 'center', gap: 10 },
  emptyEmoji: { fontSize: 52 },
  emptyTitle: { fontSize: 20, fontWeight: '800' },
  emptySub: { fontSize: 14, textAlign: 'center', lineHeight: 20 },
  emptyBtn: { marginTop: 8, paddingHorizontal: 24, paddingVertical: 14, borderRadius: 14 },
  emptyBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
});
