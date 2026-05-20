import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Dimensions,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { Audio } from 'expo-av';
import { Palette } from '@/constants/theme';

const { width: W, height: H } = Dimensions.get('window');
const NUM_PARTICLES = 70;

// Pre-load sound once at module level
let _sound: Audio.Sound | null = null;
async function loadSound() {
  if (_sound || Platform.OS === 'web') return;
  try {
    await Audio.setAudioModeAsync({ playsInSilentModeIOS: true, staysActiveInBackground: false });
    const { sound } = await Audio.Sound.createAsync(
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      require('../assets/sounds/success.wav'),
      { shouldPlay: false }
    );
    _sound = sound;
  } catch { /* ignore */ }
}
loadSound();

async function playChime() {
  if (Platform.OS === 'web') return;
  try {
    if (_sound) {
      await _sound.setPositionAsync(0);
      await _sound.playAsync();
    }
  } catch { /* ignore */ }
}

async function hapticClap() {
  if (Platform.OS === 'web') return;
  const pattern = [0, 90, 180, 310, 440, 570, 700, 830];
  for (const delay of pattern) {
    setTimeout(async () => {
      try {
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
        setTimeout(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light), 45);
      } catch { /* ignore */ }
    }, delay);
  }
}

interface Particle {
  x: Animated.Value;
  y: Animated.Value;
  opacity: Animated.Value;
  scale: Animated.Value;
  color: string;
  size: number;
  angle: number;
  distance: number;
  duration: number;
}

function makeParticles(): Particle[] {
  return Array.from({ length: NUM_PARTICLES }, () => ({
    x: new Animated.Value(0),
    y: new Animated.Value(0),
    opacity: new Animated.Value(0),
    scale: new Animated.Value(1),
    color: Palette.confetti[Math.floor(Math.random() * Palette.confetti.length)],
    size: 6 + Math.random() * 16,
    angle: Math.random() * Math.PI * 2,
    distance: 100 + Math.random() * 320,
    duration: 1000 + Math.random() * 1000,
  }));
}

interface Props {
  visible: boolean;
  onDone: () => void;
}

export function AllDoneOverlay({ visible, onDone }: Props) {
  const particles = useRef<Particle[]>(makeParticles());
  const bgOpacity = useRef(new Animated.Value(0)).current;
  const cardScale = useRef(new Animated.Value(0.4)).current;
  const cardOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!visible) return;

    particles.current.forEach(p => {
      p.x.setValue(0);
      p.y.setValue(0);
      p.opacity.setValue(0);
      p.scale.setValue(1);
    });
    bgOpacity.setValue(0);
    cardScale.setValue(0.4);
    cardOpacity.setValue(0);

    playChime();
    hapticClap();

    const particleAnims = particles.current.map(p => {
      const dx = Math.sin(p.angle) * p.distance;
      const dy = Math.cos(p.angle) * p.distance;
      return Animated.parallel([
        Animated.sequence([
          Animated.timing(p.opacity, { toValue: 1, duration: 60, useNativeDriver: true }),
          Animated.timing(p.opacity, { toValue: 0, duration: p.duration * 0.5, delay: p.duration * 0.5, useNativeDriver: true }),
        ]),
        Animated.timing(p.x, { toValue: dx, duration: p.duration, useNativeDriver: true }),
        Animated.timing(p.y, { toValue: dy, duration: p.duration, useNativeDriver: true }),
        Animated.timing(p.scale, { toValue: 0.1, duration: p.duration, useNativeDriver: true }),
      ]);
    });

    Animated.parallel([
      ...particleAnims,
      Animated.sequence([
        Animated.timing(bgOpacity, { toValue: 0.9, duration: 300, useNativeDriver: true }),
        Animated.delay(2400),
        Animated.timing(bgOpacity, { toValue: 0, duration: 400, useNativeDriver: true }),
      ]),
      Animated.sequence([
        Animated.parallel([
          Animated.timing(cardOpacity, { toValue: 1, duration: 280, useNativeDriver: true }),
          Animated.spring(cardScale, { toValue: 1, useNativeDriver: true, speed: 10, bounciness: 14 }),
        ]),
        Animated.delay(2200),
        Animated.parallel([
          Animated.timing(cardOpacity, { toValue: 0, duration: 300, useNativeDriver: true }),
          Animated.timing(cardScale, { toValue: 0.8, duration: 300, useNativeDriver: true }),
        ]),
      ]),
    ]).start(() => onDone());
  }, [visible]);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={onDone}
    >
      <Animated.View style={[StyleSheet.absoluteFill, styles.bg, { opacity: bgOpacity }]} />

      <View style={styles.particleOrigin} pointerEvents="none">
        {particles.current.map((p, i) => (
          <Animated.View
            key={i}
            style={[
              styles.particle,
              {
                width: p.size,
                height: p.size,
                borderRadius: p.size / 2,
                backgroundColor: p.color,
                opacity: p.opacity,
                transform: [{ translateX: p.x }, { translateY: p.y }, { scale: p.scale }],
              },
            ]}
          />
        ))}
      </View>

      <Pressable style={styles.pressArea} onPress={onDone}>
        <Animated.View
          style={[styles.card, { opacity: cardOpacity, transform: [{ scale: cardScale }] }]}
        >
          <Text style={styles.trophy}>🏆</Text>
          <Text style={styles.title}>Amazing!</Text>
          <Text style={styles.subtitle}>All habits done today!</Text>
          <Text style={styles.body}>You're absolutely crushing it 🔥</Text>
          <View style={styles.claps}>
            <Text style={styles.clap}>👏</Text>
            <Text style={styles.clap}>👏</Text>
            <Text style={styles.clap}>👏</Text>
          </View>
          <Text style={styles.hint}>Tap anywhere to continue</Text>
        </Animated.View>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  bg: {
    backgroundColor: '#000',
  },
  particleOrigin: {
    position: 'absolute',
    left: W / 2,
    top: H / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  particle: {
    position: 'absolute',
  },
  pressArea: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    backgroundColor: '#1A1A2E',
    borderRadius: 28,
    paddingVertical: 44,
    paddingHorizontal: 36,
    alignItems: 'center',
    gap: 10,
    marginHorizontal: 28,
    borderWidth: 2,
    borderColor: Palette.success,
    shadowColor: Palette.success,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 24,
    elevation: 20,
  },
  trophy: { fontSize: 80, marginBottom: 4 },
  title: { fontSize: 40, fontWeight: '900', color: '#ECEDEE', letterSpacing: -0.5 },
  subtitle: { fontSize: 18, fontWeight: '700', color: Palette.success, textAlign: 'center' },
  body: { fontSize: 15, color: '#9BA1A6', textAlign: 'center', marginTop: 2 },
  claps: { flexDirection: 'row', gap: 8, marginTop: 8 },
  clap: { fontSize: 32 },
  hint: { fontSize: 12, color: '#4B4B6A', marginTop: 16 },
});
