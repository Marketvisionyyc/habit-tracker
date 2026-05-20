import { Platform } from 'react-native';

export const Colors = {
  light: {
    text: '#11181C',
    background: '#F9F9FF',
    surface: '#FFFFFF',
    card: '#EDE9FE',
    tint: '#7C3AED',
    icon: '#687076',
    tabIconDefault: '#687076',
    tabIconSelected: '#7C3AED',
    border: '#E4E4F0',
    subtext: '#6B7280',
  },
  dark: {
    text: '#ECEDEE',
    background: '#0A0A12',
    surface: '#1E1E2E',
    card: '#252540',
    tint: '#8B5CF6',
    icon: '#9BA1A6',
    tabIconDefault: '#9BA1A6',
    tabIconSelected: '#8B5CF6',
    border: '#2D2D44',
    subtext: '#9CA3AF',
  },
} as const;

export const Palette = {
  primary: '#7C3AED',
  primaryLight: '#8B5CF6',
  success: '#10B981',
  successLight: '#34D399',
  warning: '#F59E0B',
  warningLight: '#FBBF24',
  danger: '#EF4444',
  confetti: ['#7C3AED', '#10B981', '#F59E0B', '#EF4444', '#EC4899', '#3B82F6', '#F97316', '#06B6D4'],
  habitColors: ['#7C3AED', '#10B981', '#F59E0B', '#EF4444', '#EC4899', '#3B82F6', '#F97316', '#06B6D4'],
} as const;

export const HABIT_ICONS = ['💧', '🏃', '📚', '🧘', '🏋️', '😴', '🥗', '💻', '🎵', '🎨', '⭐', '❤️', '📝', '🌿', '❄️'];

export const Fonts = Platform.select({
  ios: {
    sans: 'system-ui',
    serif: 'ui-serif',
    rounded: 'ui-rounded',
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
    serif: "Georgia, 'Times New Roman', serif",
    rounded: "'SF Pro Rounded', 'Hiragino Maru Gothic ProN', Meiryo, 'MS PGothic', sans-serif",
    mono: "SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace",
  },
});
