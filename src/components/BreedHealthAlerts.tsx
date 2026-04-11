import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { getBreedRisks } from '../data/breedHealthRisks';
import type { AnimalType } from '../types';
import { theme } from '../theme';

interface Props {
  animalType: AnimalType;
  breed: string;
}

export function BreedHealthAlerts({ animalType, breed }: Props) {
  if (!breed) return null;

  const risks = getBreedRisks(animalType, breed);
  if (!risks) return null;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Ionicons name="alert-circle" size={20} color={theme.colors.warning} />
        <Text style={styles.headerText}>Breed Health Alerts</Text>
      </View>
      <Text style={styles.disclaimer}>
        Common health risks for {breed}s. Consult your vet for personalized advice.
      </Text>
      {risks.map((risk, index) => (
        <View key={index} style={styles.riskCard}>
          <Text style={styles.condition}>{risk.condition}</Text>
          <Text style={styles.description}>{risk.description}</Text>
          <View style={styles.screeningRow}>
            <Ionicons name="checkmark-circle-outline" size={16} color={theme.colors.success} />
            <Text style={styles.screening}>{risk.screening}</Text>
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: theme.spacing.md },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.xs,
  },
  headerText: { ...theme.typography.h3, color: theme.colors.textPrimary },
  disclaimer: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
    fontStyle: 'italic',
    marginBottom: theme.spacing.md,
  },
  riskCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.sm,
    borderLeftWidth: 3,
    borderLeftColor: theme.colors.warning,
  },
  condition: { ...theme.typography.body, fontWeight: '600', color: theme.colors.textPrimary },
  description: { ...theme.typography.bodySmall, color: theme.colors.textSecondary, marginTop: 4 },
  screeningRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    marginTop: theme.spacing.sm,
  },
  screening: { ...theme.typography.caption, color: theme.colors.success, flex: 1 },
});
