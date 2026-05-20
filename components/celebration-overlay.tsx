import React, { useEffect, useRef } from 'react';
import { Animated, Dimensions, StyleSheet, Text, View } from 'react-native';
import { Palette } from '@/constants/theme';

const { width: W, height: H } = Dimensions.get('window');
const NUM_PARTICLES = 30;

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
    size: 8 + Math.random() * 10,
    angle: (Math.random() * Math.PI * 1.4) - Math.PI * 0.7, // fan upward
    distance: 120 + Math.random() * 180,
    duration: 900 + Math.random() * 600,
  }));
}

interface Props {
  visible: boolean;
  onDone: () => void;
  message?: string;
}

export function CelebrationOverlay({ visible, onDone, message }: Props) {
  const particles = useRef<Particle[]>(makeParticles());
  const messageOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!visible) return;

    const ps = particles.current;
    ps.forEach(p => {
      p.x.setValue(0);
      p.y.setValue(0);
      p.opacity.setValue(0);
      p.scale.setValue(1);
    });
    messageOpacity.setValue(0);

    const anims = ps.map(p => {
      const dx = Math.sin(p.angle) * p.distance;
      const dy = -Math.abs(Math.cos(p.angle)) * p.distance - 60;
      return Animated.parallel([
        Animated.sequence([
          Animated.timing(p.opacity, { toValue: 1, duration: 80, useNativeDriver: true }),
          Animated.timing(p.opacity, { toValue: 0, duration: p.duration * 0.6, delay: p.duration * 0.4, useNativeDriver: true }),
        ]),
        Animated.timing(p.x, { toValue: dx, duration: p.duration, useNativeDriver: true }),
        Animated.timing(p.y, { toValue: dy, duration: p.duration, useNativeDriver: true }),
        Animated.timing(p.scale, { toValue: 0.2, duration: p.duration, useNativeDriver: true }),
      ]);
    });

    Animated.parallel([
      ...anims,
      Animated.sequence([
        Animated.timing(messageOpacity, { toValue: 1, duration: 300, useNativeDriver: true }),
        Animated.delay(1200),
        Animated.timing(messageOpacity, { toValue: 0, duration: 300, useNativeDriver: true }),
      ]),
    ]).start(() => onDone());
  }, [visible]);

  if (!visible) return null;

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <View style={styles.center}>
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
        {message ? (
          <Animated.View style={[styles.messageBubble, { opacity: messageOpacity }]}>
            <Text style={styles.messageText}>{message}</Text>
          </Animated.View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  center: {
    position: 'absolute',
    bottom: H * 0.35,
    left: W / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  particle: {
    position: 'absolute',
  },
  messageBubble: {
    position: 'absolute',
    bottom: 60,
    backgroundColor: 'rgba(124, 58, 237, 0.95)',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    width: 200,
    alignItems: 'center',
  },
  messageText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
  },
});
