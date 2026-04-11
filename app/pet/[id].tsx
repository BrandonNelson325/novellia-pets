import { useState, useCallback } from 'react';
import {
  View, Text, Image, ScrollView, TouchableOpacity,
  StyleSheet, Alert, ActivityIndicator,
} from 'react-native';
import { useRouter, useLocalSearchParams, useFocusEffect, Stack } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { getPetById, deletePet } from '../../src/db/pets';
import { getVaccinesByPet, deleteVaccine } from '../../src/db/records';
import { getAllergiesByPet, deleteAllergy } from '../../src/db/records';
import { getMedicationsByPet, deleteMedication } from '../../src/db/records';
import { RecordCard } from '../../src/components/RecordCard';
import { BreedHealthAlerts } from '../../src/components/BreedHealthAlerts';
import { sharePetSummaryPDF } from '../../src/utils/share';
import { ANIMAL_TYPES } from '../../src/types';
import { getAge, formatDateShort } from '../../src/utils/dates';
import { theme } from '../../src/theme';
import type { Pet, Vaccine, Allergy, Medication } from '../../src/types';

type RecordTab = 'vaccines' | 'allergies' | 'medications';

export default function PetDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [pet, setPet] = useState<Pet | null>(null);
  const [vaccines, setVaccines] = useState<Vaccine[]>([]);
  const [allergies, setAllergies] = useState<Allergy[]>([]);
  const [medications, setMedications] = useState<Medication[]>([]);
  const [activeTab, setActiveTab] = useState<RecordTab>('vaccines');
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    const petId = Number(id);
    const [p, v, a, m] = await Promise.all([
      getPetById(petId),
      getVaccinesByPet(petId),
      getAllergiesByPet(petId),
      getMedicationsByPet(petId),
    ]);
    setPet(p);
    setVaccines(v);
    setAllergies(a);
    setMedications(m);
    setLoading(false);
  }, [id]);

  useFocusEffect(useCallback(() => { loadData(); }, [loadData]));

  async function handleDeletePet() {
    Alert.alert('Delete Pet', `Are you sure you want to delete ${pet?.name}? All records will be lost.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive',
        onPress: async () => { await deletePet(Number(id)); router.back(); },
      },
    ]);
  }

  if (loading || !pet) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }

  const animalInfo = ANIMAL_TYPES.find((a) => a.value === pet.animal_type);
  const tabs: { key: RecordTab; label: string; count: number }[] = [
    { key: 'vaccines', label: 'Vaccines', count: vaccines.length },
    { key: 'allergies', label: 'Allergies', count: allergies.length },
    { key: 'medications', label: 'Meds', count: medications.length },
  ];

  return (
    <>
      <Stack.Screen
        options={{
          title: pet.name,
          headerRight: () => (
            <View style={{ flexDirection: 'row', gap: 16 }}>
              <TouchableOpacity onPress={() => sharePetSummaryPDF({ pet, vaccines, allergies, medications })}>
                <Ionicons name="share-outline" size={22} color={theme.colors.textOnDark} />
              </TouchableOpacity>
              <TouchableOpacity onPress={() => router.push(`/pet/add?petId=${pet.id}`)}>
                <Ionicons name="pencil" size={22} color={theme.colors.textOnDark} />
              </TouchableOpacity>
              <TouchableOpacity onPress={handleDeletePet}>
                <Ionicons name="trash-outline" size={22} color={theme.colors.danger} />
              </TouchableOpacity>
            </View>
          ),
        }}
      />
      <ScrollView style={styles.container}>
        <View style={styles.header}>
          {pet.photo_uri ? (
            <Image source={{ uri: pet.photo_uri }} style={styles.photo} />
          ) : (
            <View style={styles.photoPlaceholder}>
              <Text style={{ fontSize: 48 }}>{animalInfo?.icon}</Text>
            </View>
          )}
          <Text style={styles.petName}>{pet.name}</Text>
          <Text style={styles.petInfo}>
            {animalInfo?.icon} {animalInfo?.label} {pet.breed ? `· ${pet.breed}` : ''}
          </Text>
          {pet.date_of_birth && (
            <Text style={styles.petAge}>{getAge(pet.date_of_birth)} old</Text>
          )}
        </View>

        <BreedHealthAlerts animalType={pet.animal_type} breed={pet.breed} />

        <View style={styles.tabBar}>
          {tabs.map((tab) => (
            <TouchableOpacity
              key={tab.key}
              style={[styles.tab, activeTab === tab.key && styles.tabActive]}
              onPress={() => setActiveTab(tab.key)}
            >
              <Text style={[styles.tabText, activeTab === tab.key && styles.tabTextActive]}>
                {tab.label} ({tab.count})
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.records}>
          {activeTab === 'vaccines' && (
            <>
              {vaccines.map((v) => (
                <RecordCard
                  key={v.id}
                  title={v.name}
                  subtitle={formatDateShort(v.date_administered)}
                  iconName="shield-checkmark"
                  iconColor={theme.colors.success}
                  onEdit={() => router.push(`/record/vaccine?petId=${pet.id}&recordId=${v.id}`)}
                  onDelete={async () => { await deleteVaccine(v.id); loadData(); }}
                />
              ))}
              <TouchableOpacity
                style={styles.addRecordButton}
                onPress={() => router.push(`/record/vaccine?petId=${pet.id}`)}
              >
                <Ionicons name="add-circle-outline" size={20} color={theme.colors.primary} />
                <Text style={styles.addRecordText}>Add Vaccine</Text>
              </TouchableOpacity>
            </>
          )}

          {activeTab === 'allergies' && (
            <>
              {allergies.map((a) => (
                <RecordCard
                  key={a.id}
                  title={a.name}
                  subtitle={`Severity: ${a.severity}`}
                  detail={JSON.parse(a.reactions).join(', ')}
                  iconName="warning"
                  iconColor={a.severity === 'severe' ? theme.colors.danger : theme.colors.warning}
                  onEdit={() => router.push(`/record/allergy?petId=${pet.id}&recordId=${a.id}`)}
                  onDelete={async () => { await deleteAllergy(a.id); loadData(); }}
                />
              ))}
              <TouchableOpacity
                style={styles.addRecordButton}
                onPress={() => router.push(`/record/allergy?petId=${pet.id}`)}
              >
                <Ionicons name="add-circle-outline" size={20} color={theme.colors.primary} />
                <Text style={styles.addRecordText}>Add Allergy</Text>
              </TouchableOpacity>
            </>
          )}

          {activeTab === 'medications' && (
            <>
              {medications.map((m) => (
                <RecordCard
                  key={m.id}
                  title={m.name}
                  subtitle={`Dosage: ${m.dosage}`}
                  detail={m.instructions || undefined}
                  iconName="medkit"
                  iconColor={theme.colors.primary}
                  onEdit={() => router.push(`/record/medication?petId=${pet.id}&recordId=${m.id}`)}
                  onDelete={async () => { await deleteMedication(m.id); loadData(); }}
                />
              ))}
              <TouchableOpacity
                style={styles.addRecordButton}
                onPress={() => router.push(`/record/medication?petId=${pet.id}`)}
              >
                <Ionicons name="add-circle-outline" size={20} color={theme.colors.primary} />
                <Text style={styles.addRecordText}>Add Medication</Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  header: {
    alignItems: 'center', paddingVertical: theme.spacing.lg,
    backgroundColor: theme.colors.surface,
    borderBottomWidth: 1, borderBottomColor: theme.colors.border,
  },
  photo: { width: 120, height: 120, borderRadius: 60 },
  photoPlaceholder: {
    width: 120, height: 120, borderRadius: 60,
    backgroundColor: '#FEF0EC', justifyContent: 'center', alignItems: 'center',
  },
  petName: { ...theme.typography.h1, color: theme.colors.textPrimary, marginTop: theme.spacing.md },
  petInfo: { ...theme.typography.body, color: theme.colors.textSecondary, marginTop: theme.spacing.xs },
  petAge: { ...theme.typography.bodySmall, color: theme.colors.primary, marginTop: theme.spacing.xs },
  tabBar: {
    flexDirection: 'row', backgroundColor: theme.colors.surface,
    borderBottomWidth: 1, borderBottomColor: theme.colors.border,
  },
  tab: {
    flex: 1, paddingVertical: theme.spacing.md, alignItems: 'center',
    borderBottomWidth: 3, borderBottomColor: 'transparent',
  },
  tabActive: { borderBottomColor: theme.colors.primary },
  tabText: { ...theme.typography.bodySmall, color: theme.colors.textSecondary, fontWeight: '500' },
  tabTextActive: { color: theme.colors.primary, fontWeight: '700' },
  records: { padding: theme.spacing.md },
  addRecordButton: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    paddingVertical: theme.spacing.md, gap: theme.spacing.sm,
    borderWidth: 1, borderColor: theme.colors.primary,
    borderRadius: theme.borderRadius.md, borderStyle: 'dashed', marginTop: theme.spacing.sm,
  },
  addRecordText: { ...theme.typography.body, color: theme.colors.primary, fontWeight: '600' },
});
