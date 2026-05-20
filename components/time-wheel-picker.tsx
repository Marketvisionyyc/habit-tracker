import React, { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ReminderTime } from '@/store/types';

const ITEM_H = 52;
const HOURS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'];
const MINUTES = ['00', '05', '10', '15', '20', '25', '30', '35', '40', '45', '50', '55'];

interface WheelColProps {
  items: string[];
  initialIndex: number;
  onSelect: (index: number) => void;
  textColor: string;
  subColor: string;
  highlightBg: string;
}

function WheelCol({ items, initialIndex, onSelect, textColor, subColor, highlightBg }: WheelColProps) {
  const ref = useRef<ScrollView>(null);
  const [selected, setSelected] = useState(initialIndex);

  useEffect(() => {
    const t = setTimeout(() => {
      ref.current?.scrollTo({ y: initialIndex * ITEM_H, animated: false });
    }, 80);
    return () => clearTimeout(t);
  }, []);

  function handleEnd(e: { nativeEvent: { contentOffset: { y: number } } }) {
    const idx = Math.max(0, Math.min(Math.round(e.nativeEvent.contentOffset.y / ITEM_H), items.length - 1));
    setSelected(idx);
    onSelect(idx);
  }

  return (
    <View style={styles.col}>
      <View style={[styles.highlight, { backgroundColor: highlightBg }]} />
      <ScrollView
        ref={ref}
        showsVerticalScrollIndicator={false}
        snapToInterval={ITEM_H}
        decelerationRate="fast"
        contentContainerStyle={{ paddingVertical: ITEM_H }}
        onMomentumScrollEnd={handleEnd}
        onScrollEndDrag={handleEnd}
      >
        {items.map((label, i) => (
          <View key={i} style={styles.item}>
            <Text
              style={[
                styles.itemText,
                {
                  color: i === selected ? textColor : subColor,
                  fontSize: i === selected ? 26 : 20,
                  fontWeight: i === selected ? '700' : '400',
                  opacity: i === selected ? 1 : 0.45,
                },
              ]}
            >
              {label}
            </Text>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

interface Props {
  value: ReminderTime;
  onChange: (v: ReminderTime) => void;
  textColor: string;
  subColor: string;
  surfaceColor: string;
  primaryColor: string;
}

export function TimeWheelPicker({ value, onChange, textColor, subColor, surfaceColor, primaryColor }: Props) {
  const hourIdx = value.hour - 1;
  const minuteIdx = Math.round(value.minute / 5);
  const highlightBg = `${primaryColor}20`;

  return (
    <View style={[styles.root, { backgroundColor: surfaceColor }]}>
      <WheelCol
        items={HOURS}
        initialIndex={hourIdx}
        onSelect={i => onChange({ ...value, hour: i + 1 })}
        textColor={textColor}
        subColor={subColor}
        highlightBg={highlightBg}
      />

      <View style={styles.colon}>
        <Text style={[styles.colonText, { color: textColor }]}>:</Text>
      </View>

      <WheelCol
        items={MINUTES}
        initialIndex={minuteIdx}
        onSelect={i => onChange({ ...value, minute: i * 5 })}
        textColor={textColor}
        subColor={subColor}
        highlightBg={highlightBg}
      />

      <View style={styles.ampmCol}>
        {(['AM', 'PM'] as const).map(period => {
          const active = (period === 'AM') === value.isAM;
          return (
            <Pressable
              key={period}
              onPress={() => onChange({ ...value, isAM: period === 'AM' })}
              style={[
                styles.ampmBtn,
                { backgroundColor: active ? primaryColor : highlightBg },
              ]}
            >
              <Text style={[styles.ampmText, { color: active ? '#fff' : subColor }]}>
                {period}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 20,
    paddingHorizontal: 8,
    overflow: 'hidden',
  },
  col: {
    flex: 1,
    height: ITEM_H * 3,
    overflow: 'hidden',
    position: 'relative',
  },
  highlight: {
    position: 'absolute',
    top: ITEM_H,
    left: 4,
    right: 4,
    height: ITEM_H,
    borderRadius: 12,
    zIndex: 0,
  },
  item: {
    height: ITEM_H,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemText: {
    textAlign: 'center',
  },
  colon: {
    paddingHorizontal: 2,
    alignItems: 'center',
    justifyContent: 'center',
    height: ITEM_H * 3,
  },
  colonText: {
    fontSize: 28,
    fontWeight: '700',
    marginTop: -8,
  },
  ampmCol: {
    gap: 8,
    paddingLeft: 12,
    paddingVertical: 12,
    justifyContent: 'center',
    height: ITEM_H * 3,
  },
  ampmBtn: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    alignItems: 'center',
    minWidth: 52,
  },
  ampmText: {
    fontSize: 15,
    fontWeight: '700',
  },
});
