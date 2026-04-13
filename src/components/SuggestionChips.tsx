import { ScrollView, TouchableOpacity, Text, StyleSheet } from 'react-native';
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
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    gap: theme.spacing.sm,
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
