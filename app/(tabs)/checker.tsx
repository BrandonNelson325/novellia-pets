import { useState, useCallback, useRef } from 'react';
import {
  View, Text, TouchableOpacity, ScrollView, StyleSheet, Alert,
  TextInput, FlatList, ActivityIndicator, KeyboardAvoidingView, Platform,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuth } from '../../src/context/AuthContext';
import { getPetsByUser } from '../../src/db/pets';
import { getVaccinesByPet } from '../../src/db/records';
import { getAllergiesByPet } from '../../src/db/records';
import { getMedicationsByPet } from '../../src/db/records';
import { sendMessage, buildSystemPrompt, parseDiagnosis, getTextBeforeDiagnosis } from '../../src/utils/claude';
import { ChatBubble } from '../../src/components/ChatBubble';
import { DiagnosisCard } from '../../src/components/DiagnosisCard';
import { SuggestionChips } from '../../src/components/SuggestionChips';
import {
  getSymptomsByAnimalType, calculateUrgency, RED_FLAGS,
  DURATION_OPTIONS, SEVERITY_OPTIONS,
  type SymptomSelection, type UrgencyResult,
} from '../../src/data/symptomChecker';
import { ANIMAL_TYPES, type Pet, type ChatMessage } from '../../src/types';
import { getAge } from '../../src/utils/dates';
import { theme } from '../../src/theme';

type Mode = 'select_pet' | 'chat' | 'questionnaire';
type QStep = 'symptoms' | 'duration' | 'severity' | 'red_flags' | 'result';

const URGENCY_COLORS: Record<string, string> = {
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
  const [mode, setMode] = useState<Mode>('select_pet');
  const [selectedPet, setSelectedPet] = useState<Pet | null>(null);

  // Chat state
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [sending, setSending] = useState(false);
  const [systemPrompt, setSystemPrompt] = useState('');
  const [showChips, setShowChips] = useState(true);
  const chatListRef = useRef<FlatList>(null);

  // Questionnaire state
  const [qStep, setQStep] = useState<QStep>('symptoms');
  const [selectedSymptoms, setSelectedSymptoms] = useState<string[]>([]);
  const [duration, setDuration] = useState<SymptomSelection['duration'] | null>(null);
  const [severity, setSeverity] = useState<SymptomSelection['severity'] | null>(null);
  const [selectedRedFlags, setSelectedRedFlags] = useState<string[]>([]);
  const [otherText, setOtherText] = useState('');
  const [qResult, setQResult] = useState<UrgencyResult | null>(null);

  useFocusEffect(
    useCallback(() => {
      if (user) getPetsByUser(user.id).then(setPets);
    }, [user])
  );

  function resetAll() {
    setMode('select_pet');
    setSelectedPet(null);
    setMessages([]);
    setInputText('');
    setSending(false);
    setSystemPrompt('');
    setShowChips(true);
    setQStep('symptoms');
    setSelectedSymptoms([]);
    setDuration(null);
    setSeverity(null);
    setSelectedRedFlags([]);
    setOtherText('');
    setQResult(null);
  }

  async function handleSelectPet(pet: Pet) {
    setSelectedPet(pet);
    // Load pet data for system prompt
    const [vaccines, allergies, medications] = await Promise.all([
      getVaccinesByPet(pet.id),
      getAllergiesByPet(pet.id),
      getMedicationsByPet(pet.id),
    ]);
    const prompt = buildSystemPrompt(pet, vaccines, allergies, medications);
    setSystemPrompt(prompt);
    setMode('chat');
    // Add greeting as first assistant message
    const age = pet.date_of_birth ? getAge(pet.date_of_birth) : '';
    const greeting = `Hi! I'm here to help with ${pet.name}${age ? ` (${age} old ${pet.breed || pet.animal_type})` : ''}. What symptoms are you seeing?`;
    setMessages([{ role: 'assistant', content: greeting }]);
  }

  async function handleSendMessage(text?: string) {
    const messageText = text || inputText.trim();
    if (!messageText || sending) return;

    setShowChips(false);
    const userMessage: ChatMessage = { role: 'user', content: messageText };
    const updatedMessages = [...messages, userMessage];
    setMessages(updatedMessages);
    setInputText('');
    setSending(true);

    try {
      const response = await sendMessage(updatedMessages, systemPrompt);
      const assistantMessage: ChatMessage = { role: 'assistant', content: response };
      setMessages([...updatedMessages, assistantMessage]);
    } catch (error) {
      const errorMessage: ChatMessage = {
        role: 'assistant',
        content: 'Sorry, I couldn\'t connect right now. Please try again or use the questionnaire for an offline assessment.',
      };
      setMessages([...updatedMessages, errorMessage]);
    } finally {
      setSending(false);
    }
  }

  // ---- Questionnaire handlers (same as before) ----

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
    setQStep('duration');
  }

  function handleDurationSelect(d: SymptomSelection['duration']) {
    setDuration(d);
    setQStep('severity');
  }

  function handleSeveritySelect(s: SymptomSelection['severity']) {
    setSeverity(s);
    setQStep('red_flags');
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
    'distended', 'swollen abdomen', 'cant walk', "can't walk", 'unable to move',
  ];

  function interpretOtherText(text: string): boolean {
    const lower = text.toLowerCase();
    return EMERGENCY_KEYWORDS.some((kw) => lower.includes(kw));
  }

  function handleQFinish() {
    const flags = [...selectedRedFlags];
    if (otherText.trim() && interpretOtherText(otherText)) {
      flags.push('other_emergency');
    }
    const urgency = calculateUrgency({
      symptoms: selectedSymptoms,
      duration: duration!,
      severity: severity!,
      redFlags: flags,
    });
    if (otherText.trim() && !interpretOtherText(otherText)) {
      urgency.tips.push(`You also mentioned: "${otherText.trim()}" — share this with your vet.`);
    }
    setQResult(urgency);
    setQStep('result');
  }

  const qStepNumber = ['symptoms', 'duration', 'severity', 'red_flags', 'result'].indexOf(qStep);

  // ---- Render ----

  // Pet selection
  if (mode === 'select_pet') {
    return (
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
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
                <MaterialCommunityIcons name={(icon as any) || 'paw'} size={28} color={theme.colors.primary} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.optionTitle}>{pet.name}</Text>
                  <Text style={styles.optionSub}>{pet.breed || pet.animal_type}</Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color={theme.colors.disabled} />
              </TouchableOpacity>
            );
          })
        )}
      </ScrollView>
    );
  }

  // AI Chat mode
  if (mode === 'chat') {
    return (
      <KeyboardAvoidingView
        style={{ flex: 1, backgroundColor: theme.colors.background }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={100}
      >
        {/* Pet info bar */}
        <View style={styles.petBar}>
          <View style={styles.petBarLeft}>
            <MaterialCommunityIcons
              name={(ANIMAL_TYPES.find((a) => a.value === selectedPet?.animal_type)?.icon as any) || 'paw'}
              size={20}
              color={theme.colors.primary}
            />
            <Text style={styles.petBarName} numberOfLines={1}>
              {selectedPet?.name} — {selectedPet?.breed || selectedPet?.animal_type}
              {selectedPet?.date_of_birth ? `, ${getAge(selectedPet.date_of_birth)}` : ''}
            </Text>
          </View>
          <TouchableOpacity onPress={() => { setMode('questionnaire'); setQStep('symptoms'); }}>
            <Text style={styles.skipLink}>Questionnaire</Text>
          </TouchableOpacity>
        </View>

        {/* Messages */}
        <FlatList
          style={{ flex: 1 }}
          ref={chatListRef}
          data={messages}
          keyExtractor={(_, i) => i.toString()}
          renderItem={({ item }) => {
            if (item.role === 'assistant') {
              const diagnosis = parseDiagnosis(item.content);
              if (diagnosis) {
                const textBefore = getTextBeforeDiagnosis(item.content);
                return (
                  <View>
                    {textBefore ? <ChatBubble content={textBefore} isUser={false} /> : null}
                    <DiagnosisCard diagnosis={diagnosis} />
                  </View>
                );
              }
            }
            return <ChatBubble content={item.content} isUser={item.role === 'user'} />;
          }}
          contentContainerStyle={styles.chatList}
          onContentSizeChange={() => chatListRef.current?.scrollToEnd({ animated: true })}
          ListFooterComponent={
            sending ? (
              <View style={styles.typingRow}>
                <View style={styles.typingBubble}>
                  <ActivityIndicator size="small" color={theme.colors.primary} />
                  <Text style={styles.typingText}>Thinking...</Text>
                </View>
              </View>
            ) : null
          }
        />

        {/* Suggestion chips */}
        {showChips && <SuggestionChips onSelect={handleSendMessage} />}

        {/* Input bar */}
        <View style={styles.inputBar}>
          <TextInput
            style={styles.chatInput}
            placeholder="Describe what's going on..."
            placeholderTextColor={theme.colors.disabled}
            value={inputText}
            onChangeText={setInputText}
            multiline
            maxLength={1000}
            editable={!sending}
          />
          <TouchableOpacity
            style={[styles.sendButton, (!inputText.trim() || sending) && styles.sendButtonDisabled]}
            onPress={() => handleSendMessage()}
            disabled={!inputText.trim() || sending}
          >
            <Ionicons name="send" size={20} color={theme.colors.textOnPrimary} />
          </TouchableOpacity>
        </View>

        {/* Done button */}
        <TouchableOpacity style={styles.doneBar} onPress={resetAll}>
          <Text style={styles.doneText}>Done</Text>
        </TouchableOpacity>
      </KeyboardAvoidingView>
    );
  }

  // Questionnaire mode (existing wizard)
  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Back to chat link */}
      <TouchableOpacity
        style={styles.backToChat}
        onPress={() => setMode('chat')}
      >
        <Ionicons name="chatbubble-ellipses-outline" size={18} color={theme.colors.primary} />
        <Text style={styles.backToChatText}>Back to AI Chat</Text>
      </TouchableOpacity>

      {/* Progress Bar */}
      {qStep !== 'result' && (
        <View style={styles.progressContainer}>
          <View style={styles.progressBar}>
            <View style={[styles.progressFill, { width: `${(qStepNumber / 4) * 100}%` }]} />
          </View>
          <Text style={styles.progressText}>Step {qStepNumber + 1} of 4</Text>
        </View>
      )}

      {/* Symptoms */}
      {qStep === 'symptoms' && selectedPet && (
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

      {/* Duration */}
      {qStep === 'duration' && (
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

      {/* Severity */}
      {qStep === 'severity' && (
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

      {/* Red Flags */}
      {qStep === 'red_flags' && (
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

          <TouchableOpacity style={styles.nextButton} onPress={handleQFinish}>
            <Text style={styles.nextButtonText}>
              {selectedRedFlags.length === 0 && !otherText.trim() ? 'None of These — Get Results' : 'Get Results'}
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Questionnaire Result */}
      {qStep === 'result' && qResult && (
        <View style={styles.resultContainer}>
          <View style={[styles.resultBadge, { backgroundColor: (URGENCY_COLORS[qResult.level] || theme.colors.warning) + '20' }]}>
            <Ionicons
              name={URGENCY_ICONS[qResult.level] || 'help-circle'}
              size={48}
              color={URGENCY_COLORS[qResult.level] || theme.colors.warning}
            />
          </View>
          <Text style={[styles.resultTitle, { color: URGENCY_COLORS[qResult.level] || theme.colors.warning }]}>
            {qResult.title}
          </Text>
          <Text style={styles.resultDescription}>{qResult.description}</Text>

          <View style={styles.tipsContainer}>
            <Text style={styles.tipsHeader}>What to Do</Text>
            {qResult.tips.map((tip, i) => (
              <View key={i} style={styles.tipRow}>
                <Ionicons name="chevron-forward-circle" size={18} color={theme.colors.primary} />
                <Text style={styles.tipText}>{tip}</Text>
              </View>
            ))}
          </View>

          <Text style={styles.disclaimerText}>
            This is not a substitute for professional veterinary advice. When in doubt, always consult your veterinarian.
          </Text>

          <TouchableOpacity style={styles.resetButton} onPress={resetAll}>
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

  // Pet selection
  stepTitle: { ...theme.typography.h2, color: theme.colors.textPrimary, marginBottom: theme.spacing.sm },
  stepHint: { ...theme.typography.bodySmall, color: theme.colors.textSecondary, marginBottom: theme.spacing.md },
  emptyText: { ...theme.typography.body, color: theme.colors.textSecondary, textAlign: 'center', marginTop: theme.spacing.xl },
  optionCard: {
    flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md,
    backgroundColor: theme.colors.surface, borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md, marginBottom: theme.spacing.sm,
    borderWidth: 1, borderColor: theme.colors.border,
  },
  optionTitle: { ...theme.typography.body, fontWeight: '600', color: theme.colors.textPrimary },
  optionSub: { ...theme.typography.bodySmall, color: theme.colors.textSecondary },

  // Chat mode
  petBar: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: theme.spacing.md, paddingVertical: theme.spacing.sm,
    backgroundColor: theme.colors.surface, borderBottomWidth: 1, borderBottomColor: theme.colors.border,
  },
  petBarLeft: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm, flex: 1 },
  petBarName: { ...theme.typography.bodySmall, color: theme.colors.textPrimary, fontWeight: '500' },
  skipLink: { ...theme.typography.bodySmall, color: theme.colors.primary, fontWeight: '600' },
  chatList: { paddingVertical: theme.spacing.md },
  typingRow: { paddingHorizontal: theme.spacing.md, marginBottom: theme.spacing.sm },
  typingBubble: {
    flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm,
    backgroundColor: theme.colors.surface, borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.md, alignSelf: 'flex-start',
    borderWidth: 1, borderColor: theme.colors.border,
  },
  typingText: { ...theme.typography.bodySmall, color: theme.colors.textSecondary, fontStyle: 'italic' },
  inputBar: {
    flexDirection: 'row', alignItems: 'flex-end', gap: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md, paddingVertical: theme.spacing.sm,
    backgroundColor: theme.colors.surface, borderTopWidth: 1, borderTopColor: theme.colors.border,
  },
  chatInput: {
    flex: 1, backgroundColor: theme.colors.inputBackground,
    borderRadius: theme.borderRadius.lg, paddingHorizontal: theme.spacing.md,
    paddingVertical: 10, ...theme.typography.body, color: theme.colors.textPrimary,
    maxHeight: 100,
  },
  sendButton: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: theme.colors.primary,
    justifyContent: 'center', alignItems: 'center',
  },
  sendButtonDisabled: { opacity: 0.4 },
  doneBar: {
    alignItems: 'center', paddingVertical: theme.spacing.sm,
    backgroundColor: theme.colors.surface, borderTopWidth: 1, borderTopColor: theme.colors.border,
  },
  doneText: { ...theme.typography.bodySmall, color: theme.colors.textSecondary },

  // Back to chat link
  backToChat: {
    flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs,
    marginBottom: theme.spacing.md,
  },
  backToChatText: { ...theme.typography.bodySmall, color: theme.colors.primary, fontWeight: '600' },

  // Questionnaire styles
  progressContainer: { marginBottom: theme.spacing.lg },
  progressBar: { height: 6, backgroundColor: theme.colors.border, borderRadius: 3, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: theme.colors.primary, borderRadius: 3 },
  progressText: { ...theme.typography.caption, color: theme.colors.textSecondary, marginTop: theme.spacing.xs },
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
  nextButton: {
    backgroundColor: theme.colors.primary, borderRadius: theme.borderRadius.md,
    paddingVertical: 16, alignItems: 'center', marginTop: theme.spacing.lg,
  },
  nextButtonText: { ...theme.typography.button, color: theme.colors.textOnPrimary },
  otherContainer: {
    marginTop: theme.spacing.md, backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md, padding: theme.spacing.md,
  },
  otherLabel: {
    ...theme.typography.bodySmall, fontWeight: '600',
    color: theme.colors.textPrimary, marginBottom: theme.spacing.sm,
  },
  otherInput: {
    backgroundColor: theme.colors.inputBackground, borderWidth: 1, borderColor: theme.colors.border,
    borderRadius: theme.borderRadius.md, paddingHorizontal: theme.spacing.md, paddingVertical: 12,
    ...theme.typography.body, color: theme.colors.textPrimary, minHeight: 60, textAlignVertical: 'top',
  },
  otherHint: { ...theme.typography.caption, marginTop: theme.spacing.xs, fontStyle: 'italic' },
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
