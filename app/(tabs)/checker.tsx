import { useState, useCallback } from 'react';
import {
  View, Text, TouchableOpacity, ScrollView, StyleSheet, Alert, TextInput,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../src/context/AuthContext';
import { getPetsByUser } from '../../src/db/pets';
import {
  getSymptomsByAnimalType, calculateUrgency, RED_FLAGS,
  DURATION_OPTIONS, SEVERITY_OPTIONS,
  type SymptomSelection, type UrgencyResult,
} from '../../src/data/symptomChecker';
import { ANIMAL_TYPES, type Pet } from '../../src/types';
import { theme } from '../../src/theme';

type Step = 'select_pet' | 'symptoms' | 'duration' | 'severity' | 'red_flags' | 'result';

const URGENCY_COLORS = {
  monitor: theme.colors.success,
  schedule_vet: theme.colors.warning,
  see_vet_soon: '#E67E22',
  emergency: theme.colors.danger,
};

const URGENCY_ICONS: Record<string, keyof typeof Ionicons.glyphMap> = {
  monitor: 'checkmark-circle',
  schedule_vet: 'calendar',
  see_vet_soon: 'time',
  emergency: 'alert-circle',
};

export default function CheckerScreen() {
  const { user } = useAuth();
  const [pets, setPets] = useState<Pet[]>([]);
  const [step, setStep] = useState<Step>('select_pet');
  const [selectedPet, setSelectedPet] = useState<Pet | null>(null);
  const [selectedSymptoms, setSelectedSymptoms] = useState<string[]>([]);
  const [duration, setDuration] = useState<SymptomSelection['duration'] | null>(null);
  const [severity, setSeverity] = useState<SymptomSelection['severity'] | null>(null);
  const [selectedRedFlags, setSelectedRedFlags] = useState<string[]>([]);
  const [otherText, setOtherText] = useState('');
  const [result, setResult] = useState<UrgencyResult | null>(null);

  useFocusEffect(
    useCallback(() => {
      if (user) getPetsByUser(user.id).then(setPets);
    }, [user])
  );

  function reset() {
    setStep('select_pet');
    setSelectedPet(null);
    setSelectedSymptoms([]);
    setDuration(null);
    setSeverity(null);
    setSelectedRedFlags([]);
    setOtherText('');
    setResult(null);
  }

  function handleSelectPet(pet: Pet) {
    setSelectedPet(pet);
    setStep('symptoms');
  }

  function toggleSymptom(id: string) {
    setSelectedSymptoms((prev) =>
      prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]
    );
  }

  function handleSymptomsNext() {
    if (selectedSymptoms.length === 0) {
      Alert.alert('Select Symptoms', 'Please select at least one symptom.');
      return;
    }
    setStep('duration');
  }

  function handleDurationSelect(d: SymptomSelection['duration']) {
    setDuration(d);
    setStep('severity');
  }

  function handleSeveritySelect(s: SymptomSelection['severity']) {
    setSeverity(s);
    setStep('red_flags');
  }

  function toggleRedFlag(id: string) {
    setSelectedRedFlags((prev) =>
      prev.includes(id) ? prev.filter((f) => f !== id) : [...prev, id]
    );
  }

  const EMERGENCY_KEYWORDS = [
    'bleeding', 'blood', 'seizure', 'convulsion', 'unconscious', 'unresponsive',
    'not breathing', 'choking', 'poison', 'toxic', 'ate', 'swallowed',
    'paralyz', 'collapse', 'faint', 'broken', 'fracture', 'hit by',
    'trauma', 'eye injury', 'snake', 'bite', 'sting', 'bloat',
    'distended', 'swollen abdomen', 'cant walk', 'can\'t walk', 'unable to move',
  ];

  function interpretOtherText(text: string): boolean {
    const lower = text.toLowerCase();
    return EMERGENCY_KEYWORDS.some((kw) => lower.includes(kw));
  }

  function handleFinish() {
    const flags = [...selectedRedFlags];
    if (otherText.trim()) {
      if (interpretOtherText(otherText)) {
        flags.push('other_emergency');
      }
    }
    const urgency = calculateUrgency({
      symptoms: selectedSymptoms,
      duration: duration!,
      severity: severity!,
      redFlags: flags,
    });
    // If they wrote something in "other" that wasn't a red flag keyword,
    // append it as extra context in the tips
    if (otherText.trim() && !interpretOtherText(otherText)) {
      urgency.tips.push(`You also mentioned: "${otherText.trim()}" — share this with your vet.`);
    }
    setResult(urgency);
    setStep('result');
  }

  const stepNumber = ['select_pet', 'symptoms', 'duration', 'severity', 'red_flags', 'result'].indexOf(step);
  const totalSteps = 5;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Progress Bar */}
      {step !== 'result' && (
        <View style={styles.progressContainer}>
          <View style={styles.progressBar}>
            <View style={[styles.progressFill, { width: `${(stepNumber / totalSteps) * 100}%` }]} />
          </View>
          <Text style={styles.progressText}>Step {stepNumber + 1} of {totalSteps}</Text>
        </View>
      )}

      {/* Step: Select Pet */}
      {step === 'select_pet' && (
        <View>
          <Text style={styles.stepTitle}>Which pet is this for?</Text>
          {pets.length === 0 ? (
            <Text style={styles.emptyText}>Add a pet first to use the symptom checker.</Text>
          ) : (
            pets.map((pet) => {
              const icon = ANIMAL_TYPES.find((a) => a.value === pet.animal_type)?.icon;
              return (
                <TouchableOpacity
                  key={pet.id}
                  style={styles.optionCard}
                  onPress={() => handleSelectPet(pet)}
                >
                  <Text style={styles.optionEmoji}>{icon}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.optionTitle}>{pet.name}</Text>
                    <Text style={styles.optionSub}>{pet.breed || pet.animal_type}</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={20} color={theme.colors.disabled} />
                </TouchableOpacity>
              );
            })
          )}
        </View>
      )}

      {/* Step: Symptoms */}
      {step === 'symptoms' && selectedPet && (
        <View>
          <Text style={styles.stepTitle}>What symptoms is {selectedPet.name} showing?</Text>
          <Text style={styles.stepHint}>Select all that apply.</Text>
          {getSymptomsByAnimalType(selectedPet.animal_type).map((symptom) => {
            const isSelected = selectedSymptoms.includes(symptom.id);
            return (
              <TouchableOpacity
                key={symptom.id}
                style={[styles.checkOption, isSelected && styles.checkOptionSelected]}
                onPress={() => toggleSymptom(symptom.id)}
              >
                <Ionicons
                  name={isSelected ? 'checkbox' : 'square-outline'}
                  size={24}
                  color={isSelected ? theme.colors.primary : theme.colors.disabled}
                />
                <Text style={[styles.checkLabel, isSelected && styles.checkLabelSelected]}>
                  {symptom.label}
                </Text>
              </TouchableOpacity>
            );
          })}
          <TouchableOpacity style={styles.nextButton} onPress={handleSymptomsNext}>
            <Text style={styles.nextButtonText}>Next</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Step: Duration */}
      {step === 'duration' && (
        <View>
          <Text style={styles.stepTitle}>How long has this been going on?</Text>
          {DURATION_OPTIONS.map((opt) => (
            <TouchableOpacity
              key={opt.value}
              style={styles.optionCard}
              onPress={() => handleDurationSelect(opt.value)}
            >
              <Text style={styles.optionTitle}>{opt.label}</Text>
              <Ionicons name="chevron-forward" size={20} color={theme.colors.disabled} />
            </TouchableOpacity>
          ))}
        </View>
      )}

      {/* Step: Severity */}
      {step === 'severity' && (
        <View>
          <Text style={styles.stepTitle}>How severe does it seem?</Text>
          {SEVERITY_OPTIONS.map((opt) => (
            <TouchableOpacity
              key={opt.value}
              style={styles.optionCard}
              onPress={() => handleSeveritySelect(opt.value)}
            >
              <View style={{ flex: 1 }}>
                <Text style={styles.optionTitle}>{opt.label}</Text>
                <Text style={styles.optionSub}>{opt.description}</Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color={theme.colors.disabled} />
            </TouchableOpacity>
          ))}
        </View>
      )}

      {/* Step: Red Flags */}
      {step === 'red_flags' && (
        <View>
          <Text style={styles.stepTitle}>Any emergency signs?</Text>
          <Text style={styles.stepHint}>Select any that apply, or tap "None" to continue.</Text>
          {RED_FLAGS.map((flag) => {
            const isSelected = selectedRedFlags.includes(flag.id);
            return (
              <TouchableOpacity
                key={flag.id}
                style={[styles.checkOption, isSelected && styles.checkOptionDanger]}
                onPress={() => toggleRedFlag(flag.id)}
              >
                <Ionicons
                  name={isSelected ? 'checkbox' : 'square-outline'}
                  size={24}
                  color={isSelected ? theme.colors.danger : theme.colors.disabled}
                />
                <Text style={[styles.checkLabel, isSelected && { color: theme.colors.danger }]}>
                  {flag.label}
                </Text>
              </TouchableOpacity>
            );
          })}
          <View style={styles.otherContainer}>
            <Text style={styles.otherLabel}>Something else?</Text>
            <TextInput
              style={styles.otherInput}
              placeholder="Describe what you're seeing..."
              placeholderTextColor={theme.colors.disabled}
              value={otherText}
              onChangeText={setOtherText}
              multiline
              numberOfLines={2}
            />
            {otherText.trim().length > 0 && (
              <Text style={[
                styles.otherHint,
                interpretOtherText(otherText) ? { color: theme.colors.danger } : { color: theme.colors.textSecondary },
              ]}>
                {interpretOtherText(otherText)
                  ? 'This sounds like it could be an emergency.'
                  : 'This will be included in your results for your vet.'}
              </Text>
            )}
          </View>

          <TouchableOpacity style={styles.nextButton} onPress={handleFinish}>
            <Text style={styles.nextButtonText}>
              {selectedRedFlags.length === 0 && !otherText.trim() ? 'None of These — Get Results' : 'Get Results'}
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Step: Result */}
      {step === 'result' && result && (
        <View style={styles.resultContainer}>
          <View style={[styles.resultBadge, { backgroundColor: URGENCY_COLORS[result.level] + '20' }]}>
            <Ionicons
              name={URGENCY_ICONS[result.level]}
              size={48}
              color={URGENCY_COLORS[result.level]}
            />
          </View>
          <Text style={[styles.resultTitle, { color: URGENCY_COLORS[result.level] }]}>
            {result.title}
          </Text>
          <Text style={styles.resultDescription}>{result.description}</Text>

          <View style={styles.tipsContainer}>
            <Text style={styles.tipsHeader}>What to Do</Text>
            {result.tips.map((tip, i) => (
              <View key={i} style={styles.tipRow}>
                <Ionicons name="chevron-forward-circle" size={18} color={theme.colors.primary} />
                <Text style={styles.tipText}>{tip}</Text>
              </View>
            ))}
          </View>

          <Text style={styles.disclaimerText}>
            This is not a substitute for professional veterinary advice. When in doubt, always consult your veterinarian.
          </Text>

          <TouchableOpacity style={styles.resetButton} onPress={reset}>
            <Text style={styles.resetButtonText}>Check Another Pet</Text>
          </TouchableOpacity>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  content: { padding: theme.spacing.lg, paddingBottom: theme.spacing.xxl },
  progressContainer: { marginBottom: theme.spacing.lg },
  progressBar: {
    height: 6, backgroundColor: theme.colors.border,
    borderRadius: 3, overflow: 'hidden',
  },
  progressFill: { height: '100%', backgroundColor: theme.colors.primary, borderRadius: 3 },
  progressText: { ...theme.typography.caption, color: theme.colors.textSecondary, marginTop: theme.spacing.xs },
  stepTitle: { ...theme.typography.h2, color: theme.colors.textPrimary, marginBottom: theme.spacing.sm },
  stepHint: { ...theme.typography.bodySmall, color: theme.colors.textSecondary, marginBottom: theme.spacing.md },
  emptyText: { ...theme.typography.body, color: theme.colors.textSecondary, textAlign: 'center', marginTop: theme.spacing.xl },
  optionCard: {
    flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md,
    backgroundColor: theme.colors.surface, borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md, marginBottom: theme.spacing.sm,
    borderWidth: 1, borderColor: theme.colors.border,
  },
  optionEmoji: { fontSize: 32 },
  optionTitle: { ...theme.typography.body, fontWeight: '600', color: theme.colors.textPrimary },
  optionSub: { ...theme.typography.bodySmall, color: theme.colors.textSecondary },
  checkOption: {
    flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md,
    paddingVertical: theme.spacing.md, paddingHorizontal: theme.spacing.md,
    marginBottom: theme.spacing.xs, borderRadius: theme.borderRadius.md,
    backgroundColor: theme.colors.surface,
  },
  checkOptionSelected: { backgroundColor: '#FEF0EC' },
  checkOptionDanger: { backgroundColor: '#FFEBEE' },
  checkLabel: { ...theme.typography.body, color: theme.colors.textPrimary, flex: 1 },
  checkLabelSelected: { color: theme.colors.primary, fontWeight: '500' },
  otherContainer: {
    marginTop: theme.spacing.md,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
  },
  otherLabel: {
    ...theme.typography.bodySmall, fontWeight: '600',
    color: theme.colors.textPrimary, marginBottom: theme.spacing.sm,
  },
  otherInput: {
    backgroundColor: theme.colors.inputBackground,
    borderWidth: 1, borderColor: theme.colors.border,
    borderRadius: theme.borderRadius.md,
    paddingHorizontal: theme.spacing.md, paddingVertical: 12,
    ...theme.typography.body, color: theme.colors.textPrimary,
    minHeight: 60, textAlignVertical: 'top',
  },
  otherHint: {
    ...theme.typography.caption, marginTop: theme.spacing.xs, fontStyle: 'italic',
  },
  nextButton: {
    backgroundColor: theme.colors.primary, borderRadius: theme.borderRadius.md,
    paddingVertical: 16, alignItems: 'center', marginTop: theme.spacing.lg,
  },
  nextButtonText: { ...theme.typography.button, color: theme.colors.textOnPrimary },
  resultContainer: { alignItems: 'center' },
  resultBadge: {
    width: 96, height: 96, borderRadius: 48,
    justifyContent: 'center', alignItems: 'center', marginBottom: theme.spacing.lg,
  },
  resultTitle: { ...theme.typography.h1, textAlign: 'center', marginBottom: theme.spacing.sm },
  resultDescription: {
    ...theme.typography.body, color: theme.colors.textSecondary,
    textAlign: 'center', marginBottom: theme.spacing.lg,
  },
  tipsContainer: {
    backgroundColor: theme.colors.surface, borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.lg, width: '100%', marginBottom: theme.spacing.lg,
  },
  tipsHeader: { ...theme.typography.h3, color: theme.colors.textPrimary, marginBottom: theme.spacing.md },
  tipRow: { flexDirection: 'row', alignItems: 'flex-start', gap: theme.spacing.sm, marginBottom: theme.spacing.sm },
  tipText: { ...theme.typography.body, color: theme.colors.textPrimary, flex: 1 },
  disclaimerText: {
    ...theme.typography.caption, color: theme.colors.textSecondary,
    textAlign: 'center', fontStyle: 'italic', marginBottom: theme.spacing.lg,
  },
  resetButton: {
    borderWidth: 2, borderColor: theme.colors.primary, borderRadius: theme.borderRadius.md,
    paddingVertical: 14, paddingHorizontal: theme.spacing.xl,
  },
  resetButtonText: { ...theme.typography.button, color: theme.colors.primary },
});
