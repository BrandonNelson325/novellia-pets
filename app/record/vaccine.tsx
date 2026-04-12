import { useState, useEffect } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  ScrollView, ActivityIndicator, Alert, Platform,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Ionicons } from '@expo/vector-icons';
import { createVaccine, updateVaccine, getVaccinesByPet } from '../../src/db/records';
import { FormField } from '../../src/components/FormField';
import { scheduleVaccineReminder, getNextVaccineDate } from '../../src/utils/notifications';
import { getPetById } from '../../src/db/pets';
import { toISODate } from '../../src/utils/dates';
import { theme } from '../../src/theme';

export default function VaccineFormScreen() {
  const router = useRouter();
  const { petId, recordId, prefillName } = useLocalSearchParams<{ petId: string; recordId?: string; prefillName?: string }>();
  const isEdit = !!recordId;

  const [name, setName] = useState('');
  const [date, setDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isEdit) loadRecord();
  }, [recordId]);

  useEffect(() => {
    if (prefillName && !isEdit) setName(decodeURIComponent(prefillName));
  }, [prefillName]);

  async function loadRecord() {
    const vaccines = await getVaccinesByPet(Number(petId));
    const record = vaccines.find((v) => v.id === Number(recordId));
    if (record) {
      setName(record.name);
      setDate(new Date(record.date_administered));
    }
  }

  async function handleSave() {
    if (!name.trim()) {
      Alert.alert('Missing Name', 'Please enter the vaccine name.');
      return;
    }
    setLoading(true);
    try {
      if (isEdit) {
        await updateVaccine(Number(recordId), name, toISODate(date));
      } else {
        await createVaccine(Number(petId), name, toISODate(date));

        // Schedule a reminder for 1 year from vaccine date
        const pet = await getPetById(Number(petId));
        if (pet) {
          const nextDue = getNextVaccineDate(toISODate(date));
          await scheduleVaccineReminder(pet.name, name, nextDue);
        }
      }
      router.back();
    } catch {
      Alert.alert('Error', 'Failed to save vaccine record.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <ScrollView style={styles.container} keyboardShouldPersistTaps="handled">
      <View style={styles.form}>
        <FormField
          label="Vaccine Name"
          placeholder="e.g., Rabies, DHPP, Bordetella"
          value={name}
          onChangeText={setName}
        />
        <View style={styles.dateSection}>
          <Text style={styles.dateLabel}>Date Administered</Text>
          <TouchableOpacity style={styles.dateButton} onPress={() => setShowDatePicker(true)}>
            <Ionicons name="calendar-outline" size={20} color={theme.colors.primary} />
            <Text style={styles.dateText}>{date.toLocaleDateString()}</Text>
          </TouchableOpacity>
          {showDatePicker && (
            <DateTimePicker
              value={date}
              mode="date"
              maximumDate={new Date()}
              onChange={(event, selectedDate) => {
                setShowDatePicker(Platform.OS === 'ios');
                if (selectedDate) setDate(selectedDate);
              }}
            />
          )}
        </View>
        <TouchableOpacity
          style={[styles.saveButton, loading && styles.saveButtonDisabled]}
          onPress={handleSave}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color={theme.colors.textOnPrimary} />
          ) : (
            <Text style={styles.saveButtonText}>{isEdit ? 'Update Vaccine' : 'Add Vaccine'}</Text>
          )}
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  form: { padding: theme.spacing.lg },
  dateSection: { marginBottom: theme.spacing.md },
  dateLabel: {
    ...theme.typography.bodySmall, fontWeight: '600',
    color: theme.colors.textPrimary, marginBottom: theme.spacing.xs,
  },
  dateButton: {
    flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm,
    backgroundColor: theme.colors.inputBackground, borderWidth: 1,
    borderColor: theme.colors.border, borderRadius: theme.borderRadius.md,
    paddingHorizontal: theme.spacing.md, paddingVertical: 14,
  },
  dateText: { ...theme.typography.body, color: theme.colors.textPrimary },
  saveButton: {
    backgroundColor: theme.colors.primary, borderRadius: theme.borderRadius.md,
    paddingVertical: 16, alignItems: 'center', marginTop: theme.spacing.md,
  },
  saveButtonDisabled: { opacity: 0.6 },
  saveButtonText: { ...theme.typography.button, color: theme.colors.textOnPrimary },
});
