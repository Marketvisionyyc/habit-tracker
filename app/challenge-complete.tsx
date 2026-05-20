import React, { useEffect, useRef, useState } from 'react';
import { Animated, Dimensions, Pressable, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { Palette } from '@/constants/theme';
import { useApp } from '@/store';
import { CelebrationOverlay } from '@/components/celebration-overlay';

const { height: H } = Dimensions.get('window');

export default function ChallengeCompleteScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { challenges, habits, claimReward } = useApp();
  const [celebrating, setCelebrating] = useState(true);

  const challenge = challenges.find(c => c.id === id);
  const challengeHabits = habits.filter(h => challenge?.habitIds.includes(h.id));

  const scale = useRef(new Animated.Value(0.5)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    Animated.parallel([
      Animated.spring(scale, { toValue: 1, useNativeDriver: true, tension: 80, friction: 8 }),
      Animated.timing(opacity, { toValue: 1, duration: 400, useNativeDriver: true }),
    ]).start();
  }, []);

  async function handleClaim() {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    if (id) await claimReward(id);
    router.back();
  }

  if (!challenge) return null;

  return (
    <View style={styles.root}>
      <CelebrationOverlay
        visible={celebrating}
        onDone={() => setCelebrating(false)}
      />

      <Animated.View style={[styles.card, { opacity, transform: [{ scale }] }]}>
        <Text style={styles.trophy}>🏆</Text>
        <Text style={styles.congrats}>Challenge{'\n'}Complete!</Text>
        <Text style={styles.sub}>
          You completed the{' '}
          <Text style={{ color: Palette.primary, fontWeight: '700' }}>{challenge.name}</Text>
        </Text>

        <View style={styles.statsRow}>
          <View style={styles.stat}>
            <Text style={styles.statNum}>{challenge.durationDays}</Text>
            <Text style={styles.statLabel}>Days{'\n'}straight</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.stat}>
            <Text style={styles.statNum}>{challengeHabits.length}</Text>
            <Text style={styles.statLabel}>Habit{challengeHabits.length !== 1 ? 's' : ''}{'\n'}tracked</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.stat}>
            <Text style={styles.statNum}>{challenge.durationDays * challengeHabits.length}</Text>
            <Text style={styles.statLabel}>Total{'\n'}check-ins</Text>
          </View>
        </View>

        <View style={styles.habitList}>
          {challengeHabits.map(h => (
            <View key={h.id} style={[styles.habitChip, { backgroundColor: `${h.color}22` }]}>
              <Text style={styles.habitChipText}>{h.icon} {h.name}</Text>
            </View>
          ))}
        </View>

        <Pressable style={styles.claimBtn} onPress={handleClaim}>
          <Text style={styles.claimBtnText}>Claim Your Reward ✨</Text>
        </Pressable>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#0A0A12',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  card: {
    backgroundColor: '#1E1E2E',
    borderRadius: 28,
    padding: 32,
    alignItems: 'center',
    width: '100%',
    borderWidth: 1,
    borderColor: '#2D2D44',
  },
  trophy: {
    fontSize: 72,
    marginBottom: 16,
  },
  congrats: {
    fontSize: 36,
    fontWeight: '900',
    color: '#ECEDEE',
    textAlign: 'center',
    lineHeight: 42,
    marginBottom: 12,
  },
  sub: {
    fontSize: 16,
    color: '#9BA1A6',
    textAlign: 'center',
    marginBottom: 28,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
    gap: 0,
  },
  stat: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  statNum: {
    fontSize: 32,
    fontWeight: '800',
    color: Palette.primary,
  },
  statLabel: {
    fontSize: 12,
    color: '#9BA1A6',
    textAlign: 'center',
    lineHeight: 16,
  },
  statDivider: {
    width: 1,
    height: 48,
    backgroundColor: '#2D2D44',
  },
  habitList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    justifyContent: 'center',
    marginBottom: 28,
  },
  habitChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
  },
  habitChipText: {
    color: '#ECEDEE',
    fontSize: 14,
    fontWeight: '600',
  },
  claimBtn: {
    backgroundColor: Palette.primary,
    paddingVertical: 18,
    paddingHorizontal: 40,
    borderRadius: 16,
    width: '100%',
    alignItems: 'center',
  },
  claimBtnText: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '700',
  },
});
