import React, { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors, Palette } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useApp } from '@/store';
import { CalendarHeatmap } from '@/components/calendar-heatmap';

type Range = 7 | 30 | 90;
const RANGES: Range[] = [7, 30, 90];

export default function ProgressScreen() {
  const scheme = useColorScheme() ?? 'light';
  const colors = Colors[scheme];
  const { habits, logs, getStreak, getDayData, getRate } = useApp();
  const [range, setRange] = useState<Range>(30);

  const streak = getStreak();

  // Always fetch 91 days so all range views pull from the same Map
  const allDayData = getDayData(91);
  const dataMap = new Map(allDayData.map(d => [d.date, d.rate]));

  // Day 1 anchor = earliest habit creation date (local date string)
  const appStartDate = habits.length === 0
    ? new Date().toISOString().split('T')[0]
    : habits.reduce((min, h) => {
        const d = h.createdAt.split('T')[0];
        return d < min ? d : min;
      }, habits[0].createdAt.split('T')[0]);

  const totalDone = logs.reduce((acc, l) => {
    const habit = habits.find(h => h.id === l.habitId);
    return acc + (habit && l.count >= habit.targetCount ? 1 : 0);
  }, 0);

  const activeDays = new Set(logs.map(l => l.date)).size;

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={[styles.pageTitle, { color: colors.text }]}>Your Progress</Text>

        {/* Stats row */}
        <View style={[styles.statsCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.statItem}>
            <Text style={styles.statEmoji}>🔥</Text>
            <Text style={[styles.statNum, { color: colors.text }]}>{streak}</Text>
            <Text style={[styles.statLabel, { color: colors.subtext }]}>Day streak</Text>
          </View>
          <View style={[styles.statDivider, { backgroundColor: colors.border }]} />
          <View style={styles.statItem}>
            <Text style={styles.statEmoji}>✅</Text>
            <Text style={[styles.statNum, { color: colors.text }]}>{totalDone}</Text>
            <Text style={[styles.statLabel, { color: colors.subtext }]}>Completions</Text>
          </View>
          <View style={[styles.statDivider, { backgroundColor: colors.border }]} />
          <View style={styles.statItem}>
            <Text style={styles.statEmoji}>📅</Text>
            <Text style={[styles.statNum, { color: colors.text }]}>{activeDays}</Text>
            <Text style={[styles.statLabel, { color: colors.subtext }]}>Active days</Text>
          </View>
        </View>

        {/* Range toggle */}
        <View style={[styles.toggleRow, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          {RANGES.map(r => (
            <Pressable
              key={r}
              onPress={() => setRange(r)}
              style={[
                styles.toggleBtn,
                r === range && { backgroundColor: Palette.primary },
              ]}
            >
              <Text
                style={[
                  styles.toggleText,
                  { color: r === range ? '#fff' : colors.subtext },
                ]}
              >
                {r}D
              </Text>
            </Pressable>
          ))}
        </View>

        {/* Calendar heatmap */}
        <View style={[styles.calCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          {habits.length === 0 ? (
            <View style={styles.calEmpty}>
              <Text style={[styles.calEmptyText, { color: colors.subtext }]}>
                Add habits to see your calendar
              </Text>
            </View>
          ) : (
            <CalendarHeatmap
              range={range}
              dataMap={dataMap}
              appStartDate={appStartDate}
              fillColor={Palette.primary}
              emptyColor={colors.border}
            />
          )}

          {/* Legend */}
          <View style={styles.legend}>
            <View style={[styles.legendBox, { backgroundColor: colors.border }]} />
            <Text style={[styles.legendText, { color: colors.subtext }]}>None</Text>
            <View style={[styles.legendBox, { backgroundColor: `${Palette.primary}55` }]} />
            <Text style={[styles.legendText, { color: colors.subtext }]}>Partial</Text>
            <View style={[styles.legendBox, { backgroundColor: Palette.primary }]} />
            <Text style={[styles.legendText, { color: colors.subtext }]}>All done</Text>
          </View>
        </View>

        {/* Per-habit completion rates */}
        {habits.length > 0 && (
          <>
            <Text style={[styles.sectionTitle, { color: colors.subtext }]}>
              Habit Consistency (30 days)
            </Text>
            <View style={[styles.habitRatesCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              {habits.map((habit, i) => {
                const rate = getRate(habit.id);
                return (
                  <View key={habit.id}>
                    {i > 0 && <View style={[styles.divider, { backgroundColor: colors.border }]} />}
                    <View style={styles.habitRateRow}>
                      <View style={[styles.habitIcon, { backgroundColor: `${habit.color}22` }]}>
                        <Text style={styles.habitEmoji}>{habit.icon}</Text>
                      </View>
                      <View style={styles.habitRateInfo}>
                        <View style={styles.habitRateHeader}>
                          <Text style={[styles.habitName, { color: colors.text }]}>{habit.name}</Text>
                          <Text style={[styles.habitPct, { color: habit.color }]}>
                            {Math.round(rate * 100)}%
                          </Text>
                        </View>
                        <View style={[styles.rateTrack, { backgroundColor: colors.border }]}>
                          <View
                            style={[
                              styles.rateFill,
                              { width: `${rate * 100}%`, backgroundColor: habit.color },
                            ]}
                          />
                        </View>
                        {habit.reminderTime && (
                          <Text style={[styles.reminderLabel, { color: colors.subtext }]}>
                            🔔 {habit.reminderTime.hour}:{String(habit.reminderTime.minute).padStart(2, '0')}{' '}
                            {habit.reminderTime.isAM ? 'AM' : 'PM'}
                          </Text>
                        )}
                      </View>
                    </View>
                  </View>
                );
              })}
            </View>
          </>
        )}

        {habits.length === 0 && (
          <View style={[styles.emptyState, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={styles.emptyEmoji}>📊</Text>
            <Text style={[styles.emptyTitle, { color: colors.text }]}>No data yet</Text>
            <Text style={[styles.emptySub, { color: colors.subtext }]}>
              Start tracking habits to see your progress here
            </Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: 20, paddingBottom: 40 },
  pageTitle: { fontSize: 28, fontWeight: '800', marginBottom: 20, marginTop: 8 },
  statsCard: {
    flexDirection: 'row',
    borderRadius: 16,
    borderWidth: 1,
    padding: 20,
    marginBottom: 16,
    alignItems: 'center',
  },
  statItem: { flex: 1, alignItems: 'center', gap: 4 },
  statEmoji: { fontSize: 22 },
  statNum: { fontSize: 28, fontWeight: '800' },
  statLabel: { fontSize: 11, textAlign: 'center' },
  statDivider: { width: 1, height: 48 },
  toggleRow: {
    flexDirection: 'row',
    borderRadius: 14,
    borderWidth: 1,
    padding: 4,
    marginBottom: 12,
    gap: 4,
  },
  toggleBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
  },
  toggleText: { fontSize: 14, fontWeight: '700' },
  calCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    marginBottom: 24,
    gap: 16,
  },
  calEmpty: { paddingVertical: 32, alignItems: 'center' },
  calEmptyText: { fontSize: 14 },
  legend: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    justifyContent: 'flex-end',
  },
  legendBox: { width: 14, height: 14, borderRadius: 3 },
  legendText: { fontSize: 11, marginRight: 4 },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    marginBottom: 12,
  },
  habitRatesCard: { borderRadius: 16, borderWidth: 1, overflow: 'hidden', marginBottom: 24 },
  habitRateRow: { flexDirection: 'row', alignItems: 'center', padding: 16, gap: 12 },
  habitIcon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  habitEmoji: { fontSize: 20 },
  habitRateInfo: { flex: 1, gap: 6 },
  habitRateHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  habitName: { fontSize: 15, fontWeight: '600' },
  habitPct: { fontSize: 14, fontWeight: '700' },
  rateTrack: { height: 6, borderRadius: 3, overflow: 'hidden' },
  rateFill: { height: '100%', borderRadius: 3 },
  reminderLabel: { fontSize: 11, marginTop: -2 },
  divider: { height: 1, marginHorizontal: 16 },
  emptyState: { borderRadius: 16, borderWidth: 1, padding: 40, alignItems: 'center', gap: 8 },
  emptyEmoji: { fontSize: 48, marginBottom: 8 },
  emptyTitle: { fontSize: 18, fontWeight: '700' },
  emptySub: { fontSize: 14, textAlign: 'center', lineHeight: 20 },
});
