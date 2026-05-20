import React, { useRef } from 'react';
import {
  Animated,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { Colors, Palette } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { Habit, HabitLog } from '@/store/types';

interface Props {
  habit: Habit;
  log: HabitLog | undefined;
  onPress: () => void;
  onCelebrate: () => void;
}

export function HabitCard({ habit, log, onPress, onCelebrate }: Props) {
  const scheme = useColorScheme() ?? 'light';
  const colors = Colors[scheme];
  const router = useRouter();
  const scale = useRef(new Animated.Value(1)).current;

  const count = log?.count ?? 0;
  const done = count >= habit.targetCount;
  const isVolume = habit.type === 'volume';

  function handlePressIn() {
    Animated.spring(scale, { toValue: 0.96, useNativeDriver: true, speed: 50 }).start();
    if (!done) Haptics.selectionAsync();
  }

  function handlePressOut() {
    Animated.spring(scale, { toValue: 1, useNativeDriver: true, speed: 50 }).start();
  }

  async function handlePress() {
    if (done) return;
    await Haptics.impactAsync(
      count + 1 === habit.targetCount
        ? Haptics.ImpactFeedbackStyle.Heavy
        : Haptics.ImpactFeedbackStyle.Light
    );
    onPress();
    if (count + 1 === habit.targetCount) {
      onCelebrate();
    }
  }

  const progressFraction = habit.targetCount > 1 ? count / habit.targetCount : done ? 1 : 0;

  return (
    <Animated.View style={[styles.wrapper, { transform: [{ scale }] }]}>
      <View
        style={[
          styles.card,
          { backgroundColor: colors.surface, borderColor: done ? habit.color : colors.border },
          done && { backgroundColor: `${habit.color}18` },
        ]}
      >
        <View style={[styles.iconCircle, { backgroundColor: `${habit.color}22` }]}>
          <Text style={styles.icon}>{habit.icon}</Text>
        </View>

        <View style={styles.info}>
          <Text style={[styles.name, { color: colors.text }]}>{habit.name}</Text>
          {isVolume ? (
            <Text style={[styles.sub, { color: colors.subtext }]}>
              {count} / {habit.targetCount} times today
            </Text>
          ) : (
            <Text style={[styles.sub, { color: done ? Palette.success : colors.subtext }]}>
              {done ? 'Done ✓' : 'Not done yet'}
            </Text>
          )}

          {isVolume && habit.targetCount > 1 && (
            <View style={[styles.track, { backgroundColor: colors.border }]}>
              <View
                style={[
                  styles.trackFill,
                  { width: `${progressFraction * 100}%`, backgroundColor: habit.color },
                ]}
              />
            </View>
          )}
        </View>

        <Pressable
          onPress={() => router.push({ pathname: '/edit-habit' as any, params: { id: habit.id } })}
          style={styles.editBtn}
          hitSlop={8}
        >
          <Text style={[styles.editBtnText, { color: colors.subtext }]}>⋮</Text>
        </Pressable>

        <Pressable
          onPress={handlePress}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          style={[
            styles.btn,
            done
              ? { backgroundColor: Palette.success }
              : { backgroundColor: `${habit.color}22`, borderWidth: 2, borderColor: habit.color },
          ]}
          disabled={done}
        >
          <Text style={[styles.btnText, { color: done ? '#fff' : habit.color }]}>
            {done ? '✓' : isVolume ? '+' : '○'}
          </Text>
        </Pressable>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: 12,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1.5,
    gap: 12,
  },
  iconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: {
    fontSize: 24,
  },
  info: {
    flex: 1,
    gap: 4,
  },
  name: {
    fontSize: 16,
    fontWeight: '600',
  },
  sub: {
    fontSize: 13,
  },
  track: {
    height: 4,
    borderRadius: 2,
    marginTop: 4,
    overflow: 'hidden',
  },
  trackFill: {
    height: '100%',
    borderRadius: 2,
  },
  editBtn: {
    paddingHorizontal: 6,
    paddingVertical: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  editBtnText: {
    fontSize: 20,
    fontWeight: '700',
    lineHeight: 24,
  },
  btn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnText: {
    fontSize: 20,
    fontWeight: '700',
  },
});
