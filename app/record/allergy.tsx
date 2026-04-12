import { useState, useEffect } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  ScrollView, ActivityIndicator, Alert,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { createAllergy, updateAllergy, getAllergiesByPet } from '../../src/db/records';
import { FormField } from '../../src/components/FormField';
import { ReactionPicker } from '../../src/components/ReactionPicker';
import type { Severity } from '../../src/types';
import { theme } from '../../src/theme';

export default function AllergyFormScreen() {
  const router = useRouter();
  const { petId, recordId, prefillName } = useLocalSearchParams<{ petId: string; recordId?: string; prefillName?: string }>();
  const isEdit = !!recordId;

  const [name, setName] = useState('');
  const [severity, setSeverity] = useState<Severity>('mild');
  const [reactions, setReactions] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isEdit) loadRecord();
  }, [recordId]);

  useEffect(() => {
    if (prefillName && !isEdit) setName(decodeURIComponent(prefillName));
  }, [prefillName]);

  async function loadRecord() {
    const allergies = await getAllergiesByPet(Number(petId));
    const record = allergies.find((a) => a.id === Number(recordId));
    if (record) {
      setName(record.name);
      setSeverity(record.severity as Severity);
      setReactions(JSON.parse(record.reactions));
    }
  }

  function toggleReaction(reaction: string) {
    setReactions((prev) =>
      prev.includes(reaction) ? prev.filter((r) => r !== reaction) : [...prev, reaction]
    );
  }

  async function handleSave() {
    if (!name.trim()) {
      Alert.alert('Missing Name', 'Please enter the allergy name.');
      return;
    }
    if (reactions.length === 0) {
      Alert.alert('Missing Reactions', 'Please select at least one reaction.');
      return;
    }
    setLoading(true);
    try {
      if (isEdit) {
        await updateAllergy(Number(recordId), name, severity, reactions);
      } else {
        await createAllergy(Number(petId), name, severity, reactions);
      }
      router.back();
    } catch {
      Alert.alert('Error', 'Failed to save allergy record.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <ScrollView style={styles.container} keyboardShouldPersistTaps="handled">
      <View style={styles.form}>
        <FormField label="Allergy Name" placeholder="e.g., Chicken, Pollen, Flea bites" value={name} onChangeText={setName} />

        <View style={styles.severitySection}>
          <Text style={styles.label}>Severity</Text>
          <View style={styles.severityRow}>
            {(['mild', 'severe'] as Severity[]).map((level) => (
              <TouchableOpacity
                key={level}
                style={[
                  styles.severityOption,
                  severity === level && (level === 'mild' ? styles.severityMild : styles.severitySevere),
                ]}
                onPress={() => setSeverity(level)}
              >
                <Text style={[styles.severityText, severity === level && styles.severityTextSelected]}>
                  {level.charAt(0).toUpperCase() + level.slice(1)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <ReactionPicker selected={reactions} onToggle={toggleReaction} />

        <TouchableOpacity
          style={[styles.saveButton, loading && styles.saveButtonDisabled]}
          onPress={handleSave}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color={theme.colors.textOnPrimary} />
          ) : (
            <Text style={styles.saveButtonText}>{isEdit ? 'Update Allergy' : 'Add Allergy'}</Text>
          )}
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  form: { padding: theme.spacing.lg },
  severitySection: { marginBottom: theme.spacing.md },
  label: {
    ...theme.typography.bodySmall, fontWeight: '600',
    color: theme.colors.textPrimary, marginBottom: theme.spacing.sm,
  },
  severityRow: { flexDirection: 'row', gap: theme.spacing.sm },
  severityOption: {
    flex: 1, paddingVertical: theme.spacing.md, alignItems: 'center',
    borderWidth: 2, borderColor: theme.colors.border, borderRadius: theme.borderRadius.md,
    backgroundColor: theme.colors.surface,
  },
  severityMild: { borderColor: theme.colors.warning, backgroundColor: '#FFF8E1' },
  severitySevere: { borderColor: theme.colors.danger, backgroundColor: '#FFEBEE' },
  severityText: { ...theme.typography.button, color: theme.colors.textSecondary },
  severityTextSelected: { color: theme.colors.textPrimary },
  saveButton: {
    backgroundColor: theme.colors.primary, borderRadius: theme.borderRadius.md,
    paddingVertical: 16, alignItems: 'center', marginTop: theme.spacing.md,
  },
  saveButtonDisabled: { opacity: 0.6 },
  saveButtonText: { ...theme.typography.button, color: theme.colors.textOnPrimary },
});
