import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { Diagnosis } from '../utils/claude';
import { theme } from '../theme';

const URGENCY_MAP: Record<string, { color: string; icon: keyof typeof Ionicons.glyphMap; label: string }> = {
  'monitor at home': { color: theme.colors.success, icon: 'checkmark-circle', label: 'Monitor at Home' },
  'schedule vet visit': { color: theme.colors.warning, icon: 'calendar', label: 'Schedule Vet Visit' },
  'see vet soon': { color: '#E67E22', icon: 'time', label: 'See Vet Soon' },
  'emergency': { color: theme.colors.danger, icon: 'alert-circle', label: 'Emergency' },
};

function getUrgencyInfo(urgency: string) {
  const key = urgency.toLowerCase().trim();
  return URGENCY_MAP[key] || URGENCY_MAP['schedule vet visit'];
}

interface Props {
  diagnosis: Diagnosis;
}

export function DiagnosisCard({ diagnosis }: Props) {
  const info = getUrgencyInfo(diagnosis.urgency);

  return (
    <View style={[styles.card, { borderLeftColor: info.color }]}>
      <View style={styles.header}>
        <View style={[styles.badge, { backgroundColor: info.color + '20' }]}>
          <Ionicons name={info.icon} size={24} color={info.color} />
        </View>
        <Text style={[styles.urgency, { color: info.color }]}>{info.label}</Text>
      </View>

      {diagnosis.summary ? (
        <Text style={styles.summary}>{diagnosis.summary}</Text>
      ) : null}

      {diagnosis.recommendations.length > 0 && (
        <View style={styles.recommendations}>
          {diagnosis.recommendations.map((rec, i) => (
            <View key={i} style={styles.recRow}>
              <Ionicons name="chevron-forward-circle" size={16} color={info.color} />
              <Text style={styles.recText}>{rec}</Text>
            </View>
          ))}
        </View>
      )}

      <Text style={styles.disclaimer}>
        This is not a substitute for professional veterinary advice.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    borderLeftWidth: 4,
    padding: theme.spacing.md,
    marginHorizontal: theme.spacing.md,
    marginBottom: theme.spacing.sm,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.sm,
  },
  badge: {
    width: 40, height: 40, borderRadius: 20,
    justifyContent: 'center', alignItems: 'center',
  },
  urgency: { ...theme.typography.h3, flex: 1 },
  summary: {
    ...theme.typography.body,
    color: theme.colors.textPrimary,
    marginBottom: theme.spacing.md,
  },
  recommendations: { marginBottom: theme.spacing.md },
  recRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.xs,
  },
  recText: { ...theme.typography.bodySmall, color: theme.colors.textPrimary, flex: 1 },
  disclaimer: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
    fontStyle: 'italic',
  },
});
