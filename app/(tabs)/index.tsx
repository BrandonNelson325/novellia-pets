import { useState, useCallback } from 'react';
import {
  View, FlatList, TouchableOpacity, StyleSheet, RefreshControl,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../src/context/AuthContext';
import { getPetsByUser } from '../../src/db/pets';
import { PetCard } from '../../src/components/PetCard';
import { EmptyState } from '../../src/components/EmptyState';
import type { Pet } from '../../src/types';
import { theme } from '../../src/theme';

export default function PetListScreen() {
  const { user } = useAuth();
  const router = useRouter();
  const [pets, setPets] = useState<Pet[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const loadPets = useCallback(async () => {
    if (!user) return;
    const results = await getPetsByUser(user.id);
    setPets(results);
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      loadPets();
    }, [loadPets])
  );

  async function onRefresh() {
    setRefreshing(true);
    await loadPets();
    setRefreshing(false);
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={pets}
        keyExtractor={(item) => item.id.toString()}
        renderItem={({ item }) => (
          <PetCard pet={item} onPress={() => router.push(`/pet/${item.id}`)} />
        )}
        contentContainerStyle={pets.length === 0 ? styles.emptyContainer : styles.list}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={theme.colors.primary}
            colors={[theme.colors.primary]}
          />
        }
        ListEmptyComponent={
          <EmptyState
            icon="paw"
            title="No Pets Yet"
            message="Add your first pet to start tracking their health records."
          />
        }
      />
      <TouchableOpacity
        style={styles.fab}
        onPress={() => router.push('/pet/add')}
        activeOpacity={0.8}
      >
        <Ionicons name="add" size={28} color={theme.colors.textOnPrimary} />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  list: { padding: theme.spacing.md },
  emptyContainer: { flex: 1 },
  fab: {
    position: 'absolute', bottom: theme.spacing.lg, right: theme.spacing.lg,
    width: 60, height: 60, borderRadius: 30,
    backgroundColor: theme.colors.primary,
    justifyContent: 'center', alignItems: 'center',
    shadowColor: '#000', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2, shadowRadius: 8, elevation: 4,
  },
});
