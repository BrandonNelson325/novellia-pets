import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { REACTIONS } from '../types';
import { theme } from '../theme';

interface Props {
  selected: string[];
  onToggle: (reaction: string) => void;
}

export function ReactionPicker({ selected, onToggle }: Props) {
  return (
    <View style={styles.container}>
      <Text style={styles.label}>Reactions</Text>
      <View style={styles.chipRow}>
        {REACTIONS.map((reaction) => {
          const isSelected = selected.includes(reaction);
          return (
            <TouchableOpacity
              key={reaction}
              style={[styles.chip, isSelected && styles.chipSelected]}
              onPress={() => onToggle(reaction)}
            >
              <Text style={[styles.chipText, isSelected && styles.chipTextSelected]}>
                {reaction}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { marginBottom: theme.spacing.md },
  label: {
    ...theme.typography.bodySmall,
    fontWeight: '600',
    color: theme.colors.textPrimary,
    marginBottom: theme.spacing.sm,
  },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm },
  chip: {
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.borderRadius.full,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
  },
  chipSelected: {
    borderColor: theme.colors.primary,
    backgroundColor: '#FEF0EC',
  },
  chipText: { ...theme.typography.bodySmall, color: theme.colors.textSecondary },
  chipTextSelected: { color: theme.colors.primary, fontWeight: '600' },
});
