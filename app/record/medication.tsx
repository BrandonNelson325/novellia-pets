import { useState, useEffect } from 'react';
import {
  View, TouchableOpacity, StyleSheet,
  ScrollView, ActivityIndicator, Alert, Text,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { createMedication, updateMedication, getMedicationsByPet } from '../../src/db/records';
import { FormField } from '../../src/components/FormField';
import { theme } from '../../src/theme';

export default function MedicationFormScreen() {
  const router = useRouter();
  const { petId, recordId, prefillName } = useLocalSearchParams<{ petId: string; recordId?: string; prefillName?: string }>();
  const isEdit = !!recordId;

  const [name, setName] = useState('');
  const [dosage, setDosage] = useState('');
  const [instructions, setInstructions] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isEdit) loadRecord();
  }, [recordId]);

  useEffect(() => {
    if (prefillName && !isEdit) setName(decodeURIComponent(prefillName));
  }, [prefillName]);

  async function loadRecord() {
    const medications = await getMedicationsByPet(Number(petId));
    const record = medications.find((m) => m.id === Number(recordId));
    if (record) {
      setName(record.name);
      setDosage(record.dosage);
      setInstructions(record.instructions);
    }
  }

  async function handleSave() {
    if (!name.trim()) {
      Alert.alert('Missing Name', 'Please enter the medication name.');
      return;
    }
    if (!dosage.trim()) {
      Alert.alert('Missing Dosage', 'Please enter the dosage.');
      return;
    }
    setLoading(true);
    try {
      if (isEdit) {
        await updateMedication(Number(recordId), name, dosage, instructions);
      } else {
        await createMedication(Number(petId), name, dosage, instructions);
      }
      router.back();
    } catch {
      Alert.alert('Error', 'Failed to save medication record.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <ScrollView style={styles.container} keyboardShouldPersistTaps="handled">
      <View style={styles.form}>
        <FormField label="Medication Name" placeholder="e.g., Apoquel, Heartgard, Amoxicillin" value={name} onChangeText={setName} />
        <FormField label="Dosage" placeholder="e.g., 3.35 mg twice daily" value={dosage} onChangeText={setDosage} />
        <FormField
          label="Instructions"
          placeholder="e.g., Give with food in the morning and evening. Monitor for drowsiness."
          value={instructions}
          onChangeText={setInstructions}
          multiline
          numberOfLines={4}
          style={{ minHeight: 100, textAlignVertical: 'top', paddingTop: 12 }}
        />
        <TouchableOpacity
          style={[styles.saveButton, loading && styles.saveButtonDisabled]}
          onPress={handleSave}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color={theme.colors.textOnPrimary} />
          ) : (
            <Text style={styles.saveButtonText}>{isEdit ? 'Update Medication' : 'Add Medication'}</Text>
          )}
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  form: { padding: theme.spacing.lg },
  saveButton: {
    backgroundColor: theme.colors.primary, borderRadius: theme.borderRadius.md,
    paddingVertical: 16, alignItems: 'center', marginTop: theme.spacing.md,
  },
  saveButtonDisabled: { opacity: 0.6 },
  saveButtonText: { ...theme.typography.button, color: theme.colors.textOnPrimary },
});
