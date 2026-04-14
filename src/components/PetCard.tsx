import { View, Text, Image, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import type { Pet } from '../types';
import { ANIMAL_TYPES } from '../types';
import { getAge } from '../utils/dates';
import { theme } from '../theme';

interface Props {
  pet: Pet;
  onPress: () => void;
  alertCount?: number;
}

export function PetCard({ pet, onPress, alertCount }: Props) {
  const animalInfo = ANIMAL_TYPES.find((a) => a.value === pet.animal_type);

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.7}>
      {pet.photo_uri ? (
        <Image source={{ uri: pet.photo_uri }} style={styles.photo} />
      ) : (
        <View style={styles.photoPlaceholder}>
          <MaterialCommunityIcons name={(animalInfo?.icon as any) ?? 'paw'} size={32} color={theme.colors.primary} />
        </View>
      )}
      <View style={styles.info}>
        <Text style={styles.name}>{pet.name}</Text>
        <Text style={styles.detail}>
          {animalInfo?.label} {pet.breed ? `· ${pet.breed}` : ''}
        </Text>
        {pet.date_of_birth && (
          <Text style={styles.age}>{getAge(pet.date_of_birth)}</Text>
        )}
      </View>
      {alertCount && alertCount > 0 ? (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{alertCount}</Text>
        </View>
      ) : (
        <Ionicons name="chevron-forward" size={24} color={theme.colors.disabled} />
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  photo: { width: 64, height: 64, borderRadius: theme.borderRadius.md },
  photoPlaceholder: {
    width: 64, height: 64, borderRadius: theme.borderRadius.md,
    backgroundColor: '#FEF0EC', justifyContent: 'center', alignItems: 'center',
  },
  info: { flex: 1, marginLeft: theme.spacing.md },
  name: { ...theme.typography.h3, color: theme.colors.textPrimary },
  detail: { ...theme.typography.bodySmall, color: theme.colors.textSecondary, marginTop: 2 },
  age: { ...theme.typography.caption, color: theme.colors.primary, marginTop: 2 },
  badge: {
    minWidth: 24, height: 24, borderRadius: 12,
    backgroundColor: theme.colors.danger, justifyContent: 'center',
    alignItems: 'center', paddingHorizontal: 6,
  },
  badgeText: { ...theme.typography.caption, color: theme.colors.textOnPrimary, fontWeight: '700' },
});
