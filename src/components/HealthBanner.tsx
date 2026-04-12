import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { HealthInsight } from '../types';
import { theme } from '../theme';

const PRIORITY_BG = {
  urgent: '#FFEBEE',
  high: '#FFF3E0',
  medium: '#FFF8E1',
  low: '#F5F5F5',
};

const PRIORITY_BORDER = {
  urgent: theme.colors.danger,
  high: '#E67E22',
  medium: theme.colors.warning,
  low: theme.colors.border,
};

interface Props {
  insight: HealthInsight;
  petName: string;
  onPress: () => void;
}

export function HealthBanner({ insight, petName, onPress }: Props) {
  const bg = PRIORITY_BG[insight.priority];
  const border = PRIORITY_BORDER[insight.priority];

  return (
    <TouchableOpacity
      style={[styles.banner, { backgroundColor: bg, borderColor: border }]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <Ionicons
        name={insight.priority === 'urgent' ? 'alert-circle' : 'warning'}
        size={22}
        color={border}
      />
      <View style={styles.content}>
        <Text style={[styles.title, { color: border }]}>{petName}</Text>
        <Text style={styles.message} numberOfLines={1}>{insight.title}</Text>
      </View>
      <Ionicons name="chevron-forward" size={20} color={border} />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: theme.spacing.md,
    marginHorizontal: theme.spacing.md,
    marginTop: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    borderWidth: 1,
    gap: theme.spacing.sm,
  },
  content: { flex: 1 },
  title: { ...theme.typography.bodySmall, fontWeight: '700' },
  message: { ...theme.typography.bodySmall, color: theme.colors.textPrimary, marginTop: 1 },
});
