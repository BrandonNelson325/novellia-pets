import { View, ScrollView, TouchableOpacity, Text, StyleSheet } from 'react-native';
import { theme } from '../theme';

const SUGGESTIONS = [
  'Vomiting',
  'Not eating',
  'Limping',
  'Scratching a lot',
  'Seems tired',
  'Diarrhea',
  'Coughing',
  'Swelling',
];

interface Props {
  onSelect: (text: string) => void;
}

export function SuggestionChips({ onSelect }: Props) {
  return (
    <View style={styles.wrapper}>
      <Text style={styles.label}>Quick suggestions:</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.container}
      >
        {SUGGESTIONS.map((text) => (
          <TouchableOpacity
            key={text}
            style={styles.chip}
            onPress={() => onSelect(text)}
            activeOpacity={0.7}
          >
            <Text style={styles.chipText}>{text}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
    paddingTop: theme.spacing.sm,
  },
  label: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
    paddingHorizontal: theme.spacing.md,
    marginBottom: theme.spacing.xs,
  },
  container: {
    paddingHorizontal: theme.spacing.md,
    paddingBottom: theme.spacing.sm,
    gap: theme.spacing.sm,
    alignItems: 'center',
  },
  chip: {
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.borderRadius.full,
    backgroundColor: '#FEF0EC',
    borderWidth: 1,
    borderColor: theme.colors.primary,
  },
  chipText: {
    ...theme.typography.bodySmall,
    color: theme.colors.primary,
    fontWeight: '500',
  },
});
