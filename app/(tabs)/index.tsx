import { useState, useCallback } from 'react';
import {
  View, FlatList, TouchableOpacity, StyleSheet, RefreshControl,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../src/context/AuthContext';
import { getPetsByUser } from '../../src/db/pets';
import { getVaccinesByPet } from '../../src/db/records';
import { getAllergiesByPet } from '../../src/db/records';
import { getMedicationsByPet } from '../../src/db/records';
import { getDismissedAlerts } from '../../src/db/alerts';
import { analyzeHealth } from '../../src/utils/healthAnalyzer';
import { PetCard } from '../../src/components/PetCard';
import { HealthBanner } from '../../src/components/HealthBanner';
import { EmptyState } from '../../src/components/EmptyState';
import type { Pet, HealthInsight } from '../../src/types';
import { theme } from '../../src/theme';

interface PetWithInsights {
  pet: Pet;
  insights: HealthInsight[];
}

export default function PetListScreen() {
  const { user } = useAuth();
  const router = useRouter();
  const [petsWithInsights, setPetsWithInsights] = useState<PetWithInsights[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    if (!user) return;
    const pets = await getPetsByUser(user.id);
    const results: PetWithInsights[] = [];
    for (const pet of pets) {
      const [vaccines, allergies, medications, dismissed] = await Promise.all([
        getVaccinesByPet(pet.id),
        getAllergiesByPet(pet.id),
        getMedicationsByPet(pet.id),
        getDismissedAlerts(pet.id),
      ]);
      const insights = analyzeHealth(pet, vaccines, allergies, medications, dismissed);
      results.push({ pet, insights });
    }
    setPetsWithInsights(results);
  }, [user]);

  useFocusEffect(useCallback(() => { loadData(); }, [loadData]));

  async function onRefresh() {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  }

  // Find the most urgent insight across all pets
  const topInsight = petsWithInsights
    .flatMap((p) => p.insights.map((i) => ({ insight: i, petName: p.pet.name, petId: p.pet.id })))
    .sort((a, b) => {
      const order = { urgent: 0, high: 1, medium: 2, low: 3 };
      return order[a.insight.priority] - order[b.insight.priority];
    })[0];

  return (
    <View style={styles.container}>
      <FlatList
        data={petsWithInsights}
        keyExtractor={(item) => item.pet.id.toString()}
        ListHeaderComponent={
          topInsight ? (
            <HealthBanner
              insight={topInsight.insight}
              petName={topInsight.petName}
              onPress={() => router.push(`/pet/${topInsight.petId}`)}
            />
          ) : null
        }
        renderItem={({ item }) => (
          <PetCard
            pet={item.pet}
            alertCount={item.insights.length}
            onPress={() => router.push(`/pet/${item.pet.id}`)}
          />
        )}
        contentContainerStyle={petsWithInsights.length === 0 ? styles.emptyContainer : styles.list}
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
