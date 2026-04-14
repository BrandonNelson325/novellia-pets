import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { ANIMAL_TYPES, type AnimalType } from '../types';
import { theme } from '../theme';

interface Props {
  selected: AnimalType | null;
  onSelect: (type: AnimalType) => void;
}

export function AnimalTypePicker({ selected, onSelect }: Props) {
  return (
    <View style={styles.container}>
      <Text style={styles.label}>Animal Type</Text>
      <View style={styles.row}>
        {ANIMAL_TYPES.map((animal) => (
          <TouchableOpacity
            key={animal.value}
            style={[styles.option, selected === animal.value && styles.optionSelected]}
            onPress={() => onSelect(animal.value)}
          >
            <MaterialCommunityIcons name={animal.icon as any} size={32} color={selected === animal.value ? theme.colors.primary : theme.colors.textSecondary} />
            <Text style={[styles.optionLabel, selected === animal.value && styles.optionLabelSelected]}>
              {animal.label}
            </Text>
          </TouchableOpacity>
        ))}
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
  row: { flexDirection: 'row', gap: theme.spacing.sm },
  option: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: theme.spacing.md,
    borderWidth: 2,
    borderColor: theme.colors.border,
    borderRadius: theme.borderRadius.md,
    backgroundColor: theme.colors.surface,
  },
  optionSelected: {
    borderColor: theme.colors.primary,
    backgroundColor: '#FEF0EC',
  },
  optionLabel: { ...theme.typography.caption, color: theme.colors.textSecondary },
  optionLabelSelected: { color: theme.colors.primary, fontWeight: '600' },
});
