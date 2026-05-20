import React from 'react';
import { Dimensions, StyleSheet, Text, View } from 'react-native';

const HEADERS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];

interface Props {
  range: 7 | 30 | 90;
  dataMap: Map<string, number>; // YYYY-MM-DD → completion rate 0–1
  appStartDate: string;         // YYYY-MM-DD — Day 1 anchor
  fillColor: string;
  emptyColor: string;
}

// Returns local YYYY-MM-DD string (avoids UTC midnight offset bugs)
function localStr(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

// Returns the Monday of the week containing `d` (local time)
function getMondayOf(d: Date): Date {
  const copy = new Date(d);
  copy.setHours(0, 0, 0, 0);
  const dow = copy.getDay(); // 0 = Sun
  copy.setDate(copy.getDate() - (dow === 0 ? 6 : dow - 1));
  return copy;
}

function shiftDays(base: Date, n: number): Date {
  const d = new Date(base);
  d.setDate(d.getDate() + n);
  return d;
}

// numWeeks per range: all anchored to the current week's Monday
const WEEKS: Record<number, number> = { 7: 2, 30: 5, 90: 13 };

export function CalendarHeatmap({ range, dataMap, appStartDate, fillColor, emptyColor }: Props) {
  const CONTENT_W = Math.min(Dimensions.get('window').width - 40, 340);
  const GAP = range === 7 ? 8 : range === 30 ? 6 : 4;
  const BOX = Math.floor((CONTENT_W - 6 * GAP) / 7);
  const numWeeks = WEEKS[range];
  const numFontSize = range === 90 ? 9 : 10;

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // All three ranges share the same anchor: Monday of the current week
  const thisMonday = getMondayOf(today);

  // Grid starts (numWeeks – 1) full weeks before this Monday
  const gridStart = shiftDays(thisMonday, -(numWeeks - 1) * 7);

  // Parse app start date as local midnight
  const appStart = new Date(appStartDate + 'T00:00:00');
  appStart.setHours(0, 0, 0, 0);

  interface Cell {
    dateStr: string;
    dayNum: number;   // 1-indexed from appStart. ≤ 0 means before the user started.
    rate: number;
    isFuture: boolean;
  }

  // Build numWeeks rows × 7 columns
  const rows: Cell[][] = [];
  for (let w = 0; w < numWeeks; w++) {
    const row: Cell[] = [];
    for (let d = 0; d < 7; d++) {
      const cell = shiftDays(gridStart, w * 7 + d);
      const dateStr = localStr(cell);
      const isFuture = cell > today;
      // Sequential day number since the user started (Day 1 = appStartDate)
      const dayNum = Math.round((cell.getTime() - appStart.getTime()) / 86400000) + 1;
      const rate = dataMap.get(dateStr) ?? 0;
      row.push({ dateStr, dayNum, rate, isFuture });
    }
    rows.push(row);
  }

  return (
    <View style={{ alignSelf: 'center', width: CONTENT_W }}>
      {/* Column headers — identical Mo–Su for all scales (this is what "linked" means) */}
      <View style={[styles.row, { gap: GAP, marginBottom: 6 }]}>
        {HEADERS.map((h, i) => (
          <View key={i} style={{ width: BOX, alignItems: 'center' }}>
            <Text style={styles.header}>{h}</Text>
          </View>
        ))}
      </View>

      {/* Calendar rows */}
      {rows.map((row, wi) => (
        <View key={wi} style={[styles.row, { gap: GAP, marginBottom: GAP }]}>
          {row.map((cell, di) => {
            // Show a box for every past day; dayNum just controls whether we label it
            const active = !cell.isFuture;
            return (
              <View
                key={di}
                style={{
                  width: BOX,
                  height: BOX,
                  borderRadius: Math.max(4, BOX * 0.18),
                  backgroundColor: active ? emptyColor : 'transparent',
                  overflow: 'hidden',
                }}
              >
                {/* Completion fill — grows upward from the bottom */}
                {active && cell.rate > 0 && (
                  <View
                    style={{
                      position: 'absolute',
                      bottom: 0,
                      left: 0,
                      right: 0,
                      height: Math.max(4, Math.round(cell.rate * BOX)),
                      backgroundColor: fillColor,
                    }}
                  />
                )}
                {/* Sequential day number */}
                {active && (
                  <Text
                    style={{
                      position: 'absolute',
                      top: 2,
                      left: 3,
                      fontSize: numFontSize,
                      fontWeight: '700',
                      color: cell.rate > 0.75 ? 'rgba(255,255,255,0.85)' : '#9CA3AF',
                    }}
                  >
                    {cell.dayNum}
                  </Text>
                )}
              </View>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row' },
  header: { fontSize: 11, fontWeight: '700', color: '#9CA3AF' },
});
