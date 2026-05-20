import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors, Palette } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useApp } from '@/store';

function relativeLabel(date: string): string {
  const today = new Date().toISOString().split('T')[0];
  const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
  if (date === today) return 'Today';
  if (date === yesterday) return 'Yesterday';
  return new Date(date + 'T00:00:00').toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: new Date(date).getFullYear() !== new Date().getFullYear() ? 'numeric' : undefined,
  });
}

export default function HistoryScreen() {
  const scheme = useColorScheme() ?? 'light';
  const colors = Colors[scheme];
  const { habits, logs } = useApp();

  const grouped = useMemo(() => {
    const map = new Map<string, typeof logs>();
    const sorted = [...logs].sort((a, b) => b.date.localeCompare(a.date));
    for (const log of sorted) {
      const arr = map.get(log.date) ?? [];
      arr.push(log);
      map.set(log.date, arr);
    }
    return Array.from(map.entries());
  }, [logs]);

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={[styles.pageTitle, { color: colors.text }]}>Activity Log</Text>

        {grouped.length === 0 ? (
          <View style={[styles.emptyState, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={styles.emptyEmoji}>📋</Text>
            <Text style={[styles.emptyTitle, { color: colors.text }]}>No activity yet</Text>
            <Text style={[styles.emptySub, { color: colors.subtext }]}>
              Start checking off habits to see your history here
            </Text>
          </View>
        ) : (
          grouped.map(([date, dayLogs]) => (
            <View key={date} style={styles.dayGroup}>
              <Text style={[styles.dayLabel, { color: colors.subtext }]}>{relativeLabel(date)}</Text>
              <View style={[styles.dayCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                {dayLogs.map((log, i) => {
                  const habit = habits.find(h => h.id === log.habitId);
                  if (!habit) return null;
                  const done = log.count >= habit.targetCount;
                  return (
                    <View key={log.id}>
                      {i > 0 && <View style={[styles.divider, { backgroundColor: colors.border }]} />}
                      <View style={styles.logRow}>
                        <View style={[styles.logIcon, { backgroundColor: `${habit.color}22` }]}>
                          <Text style={styles.logEmoji}>{habit.icon}</Text>
                        </View>
                        <View style={styles.logInfo}>
                          <Text style={[styles.logName, { color: colors.text }]}>{habit.name}</Text>
                          <Text style={[styles.logSub, { color: colors.subtext }]}>
                            {habit.type === 'volume'
                              ? `${log.count} of ${habit.targetCount} times`
                              : done
                              ? 'Completed'
                              : 'Partial'}
                          </Text>
                        </View>
                        <View
                          style={[
                            styles.statusBadge,
                            { backgroundColor: done ? `${Palette.success}22` : `${colors.border}` },
                          ]}
                        >
                          <Text
                            style={[
                              styles.statusText,
                              { color: done ? Palette.success : colors.subtext },
                            ]}
                          >
                            {done ? '✓' : `${log.count}/${habit.targetCount}`}
                          </Text>
                        </View>
                      </View>
                    </View>
                  );
                })}
              </View>
            </View>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  pageTitle: {
    fontSize: 28,
    fontWeight: '800',
    marginBottom: 20,
    marginTop: 8,
  },
  dayGroup: {
    marginBottom: 20,
  },
  dayLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    marginBottom: 8,
  },
  dayCard: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
  },
  logRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    gap: 12,
  },
  logIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logEmoji: {
    fontSize: 20,
  },
  logInfo: {
    flex: 1,
    gap: 2,
  },
  logName: {
    fontSize: 15,
    fontWeight: '600',
  },
  logSub: {
    fontSize: 12,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
  },
  statusText: {
    fontSize: 13,
    fontWeight: '700',
  },
  divider: {
    height: 1,
    marginHorizontal: 14,
  },
  emptyState: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 40,
    alignItems: 'center',
    gap: 8,
  },
  emptyEmoji: {
    fontSize: 48,
    marginBottom: 8,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  emptySub: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
});
