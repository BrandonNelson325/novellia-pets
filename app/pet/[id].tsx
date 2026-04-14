import { useState, useCallback } from 'react';
import {
  View, Text, Image, ScrollView, TouchableOpacity,
  StyleSheet, Alert, ActivityIndicator,
} from 'react-native';
import { useRouter, useLocalSearchParams, useFocusEffect, Stack } from 'expo-router';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPickerExpo from 'expo-document-picker';
import { getPetById, deletePet } from '../../src/db/pets';
import { getVaccinesByPet, deleteVaccine } from '../../src/db/records';
import { getAllergiesByPet, deleteAllergy } from '../../src/db/records';
import { getMedicationsByPet, deleteMedication } from '../../src/db/records';
import { getDocumentsByPet, createDocument, deleteDocument } from '../../src/db/documents';
import { getDismissedAlerts, dismissAlert } from '../../src/db/alerts';
import { analyzeHealth } from '../../src/utils/healthAnalyzer';
import { RecordCard } from '../../src/components/RecordCard';
import { HealthInsightCard } from '../../src/components/HealthInsightCard';
import { BreedHealthAlerts } from '../../src/components/BreedHealthAlerts';
import { sharePetSummaryPDF } from '../../src/utils/share';
import { ANIMAL_TYPES } from '../../src/types';
import { getAge, formatDateShort } from '../../src/utils/dates';
import { theme } from '../../src/theme';
import type { Pet, Vaccine, Allergy, Medication, HealthInsight, Document } from '../../src/types';

export default function PetDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [pet, setPet] = useState<Pet | null>(null);
  const [vaccines, setVaccines] = useState<Vaccine[]>([]);
  const [allergies, setAllergies] = useState<Allergy[]>([]);
  const [medications, setMedications] = useState<Medication[]>([]);
  const [documents, setDocuments] = useState<Document[]>([]);
  const [insights, setInsights] = useState<HealthInsight[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    const petId = Number(id);
    const [p, v, a, m, docs, dismissed] = await Promise.all([
      getPetById(petId),
      getVaccinesByPet(petId),
      getAllergiesByPet(petId),
      getMedicationsByPet(petId),
      getDocumentsByPet(petId),
      getDismissedAlerts(petId),
    ]);
    setPet(p);
    setVaccines(v);
    setAllergies(a);
    setMedications(m);
    setDocuments(docs);
    if (p) {
      setInsights(analyzeHealth(p, v, a, m, dismissed));
    }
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

  async function handleDismiss(key: string) {
    await dismissAlert(Number(id), key);
    setInsights((prev) => prev.filter((i) => i.key !== key));
  }

  function handleInsightAction(insight: HealthInsight) {
    if (insight.actionType === 'add_vaccine' && insight.actionParams) {
      router.push(`/record/vaccine?petId=${insight.actionParams.petId}&prefillName=${encodeURIComponent(insight.actionParams.prefillName ?? '')}`);
    } else if (insight.actionType === 'add_record') {
      router.push(`/record/vaccine?petId=${pet!.id}`);
    } else {
      handleDismiss(insight.key);
    }
  }

  function showDocumentOptions() {
    Alert.alert('Upload Document', 'Choose a source', [
      { text: 'Take Photo', onPress: () => pickDocumentPhoto(true) },
      { text: 'Photo Library', onPress: () => pickDocumentPhoto(false) },
      { text: 'Choose PDF', onPress: pickPDF },
      { text: 'Cancel', style: 'cancel' },
    ]);
  }

  async function pickDocumentPhoto(fromCamera: boolean) {
    const permission = fromCamera
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Permission Required', `Please grant ${fromCamera ? 'camera' : 'photo library'} access.`);
      return;
    }
    const result = fromCamera
      ? await ImagePicker.launchCameraAsync({ quality: 0.8 })
      : await ImagePicker.launchImageLibraryAsync({ quality: 0.8 });
    if (!result.canceled && result.assets[0]) {
      const uri = result.assets[0].uri;
      const fileName = uri.split('/').pop() || 'Photo';
      await createDocument(Number(id), fileName, uri, 'photo');
      loadData();
    }
  }

  async function pickPDF() {
    const result = await DocumentPickerExpo.getDocumentAsync({
      type: 'application/pdf',
      copyToCacheDirectory: true,
    });
    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      await createDocument(Number(id), asset.name || 'Document', asset.uri, 'pdf');
      loadData();
    }
  }

  async function handleDeleteDocument(docId: number, docName: string) {
    Alert.alert('Delete Document', `Delete "${docName}"?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => { await deleteDocument(docId); loadData(); } },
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
              <TouchableOpacity onPress={handleDeletePet}>
                <Ionicons name="trash-outline" size={22} color={theme.colors.danger} />
              </TouchableOpacity>
            </View>
          ),
        }}
      />
      <ScrollView style={styles.container}>
        {/* Pet Header */}
        <View style={styles.header}>
          {pet.photo_uri ? (
            <Image source={{ uri: pet.photo_uri }} style={styles.photo} />
          ) : (
            <View style={styles.photoPlaceholder}>
              <MaterialCommunityIcons name={(animalInfo?.icon as any) ?? 'paw'} size={48} color={theme.colors.primary} />
            </View>
          )}
          <Text style={styles.petName}>{pet.name}</Text>
          <Text style={styles.petInfo}>
            {animalInfo?.label} {pet.breed ? `· ${pet.breed}` : ''}
          </Text>
          {pet.date_of_birth && (
            <Text style={styles.petAge}>{getAge(pet.date_of_birth)} old</Text>
          )}
          <TouchableOpacity
            style={styles.editButton}
            onPress={() => router.push(`/pet/add?petId=${pet.id}`)}
          >
            <Ionicons name="pencil" size={16} color={theme.colors.primary} />
            <Text style={styles.editButtonText}>Edit Pet Info</Text>
          </TouchableOpacity>
        </View>

        <BreedHealthAlerts animalType={pet.animal_type} breed={pet.breed} />

        {/* Health Insights */}
        {insights.length > 0 ? (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Ionicons name="pulse" size={20} color={theme.colors.primary} />
              <Text style={styles.sectionTitle}>Health Insights</Text>
            </View>
            {insights.map((insight) => (
              <HealthInsightCard
                key={insight.key}
                insight={insight}
                onAction={() => handleInsightAction(insight)}
                onDismiss={() => handleDismiss(insight.key)}
              />
            ))}
          </View>
        ) : (
          <View style={styles.allClear}>
            <Ionicons name="checkmark-circle" size={24} color={theme.colors.success} />
            <Text style={styles.allClearText}>All caught up! No recommendations right now.</Text>
          </View>
        )}

        {/* Vaccines Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Ionicons name="shield-checkmark" size={20} color={theme.colors.success} />
            <Text style={styles.sectionTitle}>Vaccines</Text>
          </View>
          {vaccines.length === 0 ? (
            <Text style={styles.emptyText}>No vaccines recorded</Text>
          ) : (
            vaccines.map((v) => (
              <RecordCard
                key={v.id}
                title={v.name}
                subtitle={formatDateShort(v.date_administered)}
                iconName="shield-checkmark"
                iconColor={theme.colors.success}
                onEdit={() => router.push(`/record/vaccine?petId=${pet.id}&recordId=${v.id}`)}
                onDelete={async () => { await deleteVaccine(v.id); loadData(); }}
              />
            ))
          )}
          <TouchableOpacity
            style={styles.addRecordButton}
            onPress={() => router.push(`/record/vaccine?petId=${pet.id}`)}
          >
            <Ionicons name="add-circle-outline" size={20} color={theme.colors.primary} />
            <Text style={styles.addRecordText}>Add Vaccine</Text>
          </TouchableOpacity>
        </View>

        {/* Allergies Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Ionicons name="warning" size={20} color={theme.colors.warning} />
            <Text style={styles.sectionTitle}>Allergies</Text>
          </View>
          {allergies.length === 0 ? (
            <Text style={styles.emptyText}>No allergies recorded</Text>
          ) : (
            allergies.map((a) => (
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
            ))
          )}
          <TouchableOpacity
            style={styles.addRecordButton}
            onPress={() => router.push(`/record/allergy?petId=${pet.id}`)}
          >
            <Ionicons name="add-circle-outline" size={20} color={theme.colors.primary} />
            <Text style={styles.addRecordText}>Add Allergy</Text>
          </TouchableOpacity>
        </View>

        {/* Medications Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Ionicons name="medkit" size={20} color={theme.colors.primary} />
            <Text style={styles.sectionTitle}>Medications</Text>
          </View>
          {medications.length === 0 ? (
            <Text style={styles.emptyText}>No medications recorded</Text>
          ) : (
            medications.map((m) => (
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
            ))
          )}
          <TouchableOpacity
            style={styles.addRecordButton}
            onPress={() => router.push(`/record/medication?petId=${pet.id}`)}
          >
            <Ionicons name="add-circle-outline" size={20} color={theme.colors.primary} />
            <Text style={styles.addRecordText}>Add Medication</Text>
          </TouchableOpacity>
        </View>

        {/* Documents Section */}
        <View style={[styles.section, { borderBottomWidth: 0 }]}>
          <View style={styles.sectionHeader}>
            <Ionicons name="document-attach" size={20} color="#6B7280" />
            <Text style={styles.sectionTitle}>Documents</Text>
          </View>
          {documents.length === 0 ? (
            <Text style={styles.emptyText}>No documents uploaded</Text>
          ) : (
            documents.map((doc) => (
              <TouchableOpacity key={doc.id} style={styles.documentRow}>
                <Ionicons
                  name={doc.file_type === 'pdf' ? 'document-text' : 'image'}
                  size={24}
                  color={doc.file_type === 'pdf' ? theme.colors.danger : theme.colors.primary}
                />
                <View style={{ flex: 1 }}>
                  <Text style={styles.documentName} numberOfLines={1}>{doc.name}</Text>
                  <Text style={styles.documentType}>{doc.file_type === 'pdf' ? 'PDF Document' : 'Photo'}</Text>
                </View>
                <TouchableOpacity onPress={() => handleDeleteDocument(doc.id, doc.name)} hitSlop={8}>
                  <Ionicons name="trash-outline" size={18} color={theme.colors.danger} />
                </TouchableOpacity>
              </TouchableOpacity>
            ))
          )}
          <TouchableOpacity
            style={styles.addRecordButton}
            onPress={showDocumentOptions}
          >
            <Ionicons name="cloud-upload-outline" size={20} color={theme.colors.primary} />
            <Text style={styles.addRecordText}>Upload Document</Text>
          </TouchableOpacity>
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
  editButton: {
    flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs,
    marginTop: theme.spacing.md, paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md, borderRadius: theme.borderRadius.full,
    borderWidth: 1, borderColor: theme.colors.primary,
  },
  editButtonText: { ...theme.typography.bodySmall, color: theme.colors.primary, fontWeight: '600' },
  section: {
    padding: theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.md,
  },
  sectionTitle: {
    ...theme.typography.h3,
    color: theme.colors.textPrimary,
  },
  emptyText: {
    ...theme.typography.bodySmall,
    color: theme.colors.disabled,
    fontStyle: 'italic',
    marginBottom: theme.spacing.sm,
  },
  addRecordButton: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    paddingVertical: theme.spacing.md, gap: theme.spacing.sm,
    borderWidth: 1, borderColor: theme.colors.primary,
    borderRadius: theme.borderRadius.md, borderStyle: 'dashed', marginTop: theme.spacing.sm,
  },
  addRecordText: { ...theme.typography.body, color: theme.colors.primary, fontWeight: '600' },
  allClear: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    padding: theme.spacing.lg,
    justifyContent: 'center',
  },
  allClearText: {
    ...theme.typography.body,
    color: theme.colors.success,
    fontWeight: '500',
  },
  documentRow: {
    flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md,
    backgroundColor: theme.colors.surface, borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md, marginBottom: theme.spacing.sm,
  },
  documentName: { ...theme.typography.body, fontWeight: '500', color: theme.colors.textPrimary },
  documentType: { ...theme.typography.caption, color: theme.colors.textSecondary, marginTop: 1 },
});
