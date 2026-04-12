import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { HealthInsight } from '../types';
import { theme } from '../theme';

const PRIORITY_COLORS = {
  urgent: theme.colors.danger,
  high: '#E67E22',
  medium: theme.colors.warning,
  low: theme.colors.textSecondary,
};

const TYPE_ICONS: Record<HealthInsight['type'], keyof typeof Ionicons.glyphMap> = {
  vaccine_overdue: 'alert-circle',
  vaccine_missing: 'shield-outline',
  screening_due: 'search',
  age_milestone: 'calendar',
  breed_watch: 'information-circle',
};

interface Props {
  insight: HealthInsight;
  onAction: () => void;
  onDismiss: () => void;
}

export function HealthInsightCard({ insight, onAction, onDismiss }: Props) {
  const color = PRIORITY_COLORS[insight.priority];

  return (
    <View style={[styles.card, { borderLeftColor: color }]}>
      <View style={styles.header}>
        <Ionicons name={TYPE_ICONS[insight.type]} size={20} color={color} />
        <Text style={[styles.title, { color }]}>{insight.title}</Text>
      </View>
      <Text style={styles.description}>{insight.description}</Text>
      <View style={styles.actions}>
        <TouchableOpacity style={[styles.actionButton, { backgroundColor: color }]} onPress={onAction}>
          <Text style={styles.actionText}>{insight.actionLabel}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.dismissButton} onPress={onDismiss}>
          <Text style={styles.dismissText}>Dismiss</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.sm,
    borderLeftWidth: 4,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.xs,
  },
  title: { ...theme.typography.body, fontWeight: '600', flex: 1 },
  description: { ...theme.typography.bodySmall, color: theme.colors.textSecondary, marginBottom: theme.spacing.md },
  actions: { flexDirection: 'row', gap: theme.spacing.sm },
  actionButton: {
    flex: 1,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.borderRadius.sm,
    alignItems: 'center',
  },
  actionText: { ...theme.typography.bodySmall, color: theme.colors.textOnPrimary, fontWeight: '600' },
  dismissButton: {
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
    borderRadius: theme.borderRadius.sm,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  dismissText: { ...theme.typography.bodySmall, color: theme.colors.textSecondary },
});
