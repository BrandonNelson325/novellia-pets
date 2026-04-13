# AI-Powered Symptom Checker Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a Claude-powered conversational AI to the symptom checker that takes free-form text about pet symptoms, asks intelligent follow-ups using pet context, and delivers a color-coded urgency diagnosis -- with the existing questionnaire as a fallback.

**Architecture:** A `claude.ts` utility builds a system prompt from the pet's real data (breed, age, allergies, meds, vaccines) and sends messages to the Anthropic Messages API via fetch. The checker screen becomes a state machine with three modes: pet selection, AI chat, or questionnaire fallback. Chat bubbles, a diagnosis card, and suggestion chips are separate focused components. Diagnosis is detected by parsing the AI's response for a structured `URGENCY:` block.

**Tech Stack:** Claude API (claude-sonnet-4-6), Anthropic Messages API via fetch, React Native, TypeScript

---

## File Structure

```
Create:
  src/utils/claude.ts               — API client, system prompt builder, diagnosis parser
  src/components/ChatBubble.tsx      — User and AI message bubbles
  src/components/DiagnosisCard.tsx   — Styled urgency assessment card
  src/components/SuggestionChips.tsx — Tappable symptom suggestion chips

Modify:
  src/types.ts                      — Add ChatMessage interface
  app/(tabs)/checker.tsx             — Replace with pet selection + chat + questionnaire modes
```

---

### Task 1: ChatMessage Type and Claude API Client

**Files:**
- Modify: `src/types.ts`
- Create: `src/utils/claude.ts`

- [ ] **Step 1: Add ChatMessage interface to types.ts**

Add at the end of `src/types.ts`:

```typescript
export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}
```

- [ ] **Step 2: Create the Claude API client**

Create `src/utils/claude.ts`:

```typescript
import type { Pet, Vaccine, Allergy, Medication, ChatMessage } from '../types';
import { getAge } from './dates';

const CLAUDE_API_KEY = 'YOUR_API_KEY_HERE';
const CLAUDE_MODEL = 'claude-sonnet-4-6';
const API_URL = 'https://api.anthropic.com/v1/messages';

export function buildSystemPrompt(
  pet: Pet,
  vaccines: Vaccine[],
  allergies: Allergy[],
  medications: Medication[]
): string {
  const age = pet.date_of_birth ? getAge(pet.date_of_birth) : 'Unknown';

  const allergyList = allergies.length > 0
    ? allergies.map((a) => `${a.name} (${a.severity} - ${JSON.parse(a.reactions).join(', ')})`).join('; ')
    : 'None recorded';

  const medList = medications.length > 0
    ? medications.map((m) => `${m.name} ${m.dosage}`).join('; ')
    : 'None recorded';

  const vaccineList = vaccines.length > 0
    ? vaccines.map((v) => `${v.name} (${v.date_administered})`).join('; ')
    : 'None recorded';

  return `You are a veterinary health assistant for the Novellia Pets app. You are helping assess symptoms for a pet with the following profile:

Name: ${pet.name}
Species: ${pet.animal_type}
Breed: ${pet.breed || 'Unknown'}
Age: ${age}
Known allergies: ${allergyList}
Current medications: ${medList}
Vaccination history: ${vaccineList}

Your job:
1. Understand what symptoms the pet is experiencing
2. Ask follow-up questions to determine: duration, severity, and any emergency signs
3. Once you have enough information, provide an urgency assessment
4. Give practical recommendations
5. Always note that you are not a replacement for professional veterinary care

Keep responses concise and conversational. Ask one follow-up question at a time.
Do not ask for information already provided in the pet profile above.

When you have enough information to assess, provide your assessment in this exact format:

URGENCY: [Monitor at Home | Schedule Vet Visit | See Vet Soon | Emergency]
SUMMARY: [one sentence summary]
RECOMMENDATIONS:
- [bullet point]
- [bullet point]
- [bullet point]

After giving your assessment, ask if they have any other questions.`;
}

export interface Diagnosis {
  urgency: string;
  summary: string;
  recommendations: string[];
}

export function parseDiagnosis(text: string): Diagnosis | null {
  if (!text.includes('URGENCY:')) return null;

  const urgencyMatch = text.match(/URGENCY:\s*(.+)/i);
  const summaryMatch = text.match(/SUMMARY:\s*(.+)/i);
  const recsSection = text.split(/RECOMMENDATIONS:/i)[1];

  if (!urgencyMatch) return null;

  const recommendations = recsSection
    ? recsSection
        .split('\n')
        .map((line) => line.replace(/^[-*•]\s*/, '').trim())
        .filter((line) => line.length > 0 && !line.startsWith('URGENCY') && !line.startsWith('SUMMARY'))
    : [];

  return {
    urgency: urgencyMatch[1].trim(),
    summary: summaryMatch ? summaryMatch[1].trim() : '',
    recommendations,
  };
}

export function getTextBeforeDiagnosis(text: string): string {
  const idx = text.indexOf('URGENCY:');
  if (idx <= 0) return '';
  return text.substring(0, idx).trim();
}

export async function sendMessage(
  messages: ChatMessage[],
  systemPrompt: string
): Promise<string> {
  const response = await fetch(API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': CLAUDE_API_KEY,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: CLAUDE_MODEL,
      max_tokens: 1024,
      system: systemPrompt,
      messages: messages.map((m) => ({ role: m.role, content: m.content })),
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Claude API error: ${response.status} - ${error}`);
  }

  const data = await response.json();
  return data.content[0].text;
}
```

- [ ] **Step 3: Commit**

```bash
git add src/types.ts src/utils/claude.ts
git commit -m "feat: add Claude API client with system prompt builder and diagnosis parser"
```

---

### Task 2: Chat UI Components

**Files:**
- Create: `src/components/ChatBubble.tsx`
- Create: `src/components/DiagnosisCard.tsx`
- Create: `src/components/SuggestionChips.tsx`

- [ ] **Step 1: Create ChatBubble component**

Create `src/components/ChatBubble.tsx`:

```tsx
import { View, Text, StyleSheet } from 'react-native';
import { theme } from '../theme';

interface Props {
  content: string;
  isUser: boolean;
}

export function ChatBubble({ content, isUser }: Props) {
  return (
    <View style={[styles.row, isUser && styles.rowUser]}>
      <View style={[styles.bubble, isUser ? styles.bubbleUser : styles.bubbleAI]}>
        <Text style={[styles.text, isUser ? styles.textUser : styles.textAI]}>
          {content}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    marginBottom: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
  },
  rowUser: { justifyContent: 'flex-end' },
  bubble: {
    maxWidth: '80%',
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.md,
  },
  bubbleUser: {
    backgroundColor: theme.colors.primary,
    borderBottomRightRadius: theme.borderRadius.sm,
  },
  bubbleAI: {
    backgroundColor: theme.colors.surface,
    borderBottomLeftRadius: theme.borderRadius.sm,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  text: { ...theme.typography.body },
  textUser: { color: theme.colors.textOnPrimary },
  textAI: { color: theme.colors.textPrimary },
});
```

- [ ] **Step 2: Create DiagnosisCard component**

Create `src/components/DiagnosisCard.tsx`:

```tsx
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { Diagnosis } from '../utils/claude';
import { theme } from '../theme';

const URGENCY_MAP: Record<string, { color: string; icon: keyof typeof Ionicons.glyphMap; label: string }> = {
  'monitor at home': { color: theme.colors.success, icon: 'checkmark-circle', label: 'Monitor at Home' },
  'schedule vet visit': { color: theme.colors.warning, icon: 'calendar', label: 'Schedule Vet Visit' },
  'see vet soon': { color: '#E67E22', icon: 'time', label: 'See Vet Soon' },
  'emergency': { color: theme.colors.danger, icon: 'alert-circle', label: 'Emergency' },
};

function getUrgencyInfo(urgency: string) {
  const key = urgency.toLowerCase().trim();
  return URGENCY_MAP[key] || URGENCY_MAP['schedule vet visit'];
}

interface Props {
  diagnosis: Diagnosis;
}

export function DiagnosisCard({ diagnosis }: Props) {
  const info = getUrgencyInfo(diagnosis.urgency);

  return (
    <View style={[styles.card, { borderLeftColor: info.color }]}>
      <View style={styles.header}>
        <View style={[styles.badge, { backgroundColor: info.color + '20' }]}>
          <Ionicons name={info.icon} size={24} color={info.color} />
        </View>
        <Text style={[styles.urgency, { color: info.color }]}>{info.label}</Text>
      </View>

      {diagnosis.summary ? (
        <Text style={styles.summary}>{diagnosis.summary}</Text>
      ) : null}

      {diagnosis.recommendations.length > 0 && (
        <View style={styles.recommendations}>
          {diagnosis.recommendations.map((rec, i) => (
            <View key={i} style={styles.recRow}>
              <Ionicons name="chevron-forward-circle" size={16} color={info.color} />
              <Text style={styles.recText}>{rec}</Text>
            </View>
          ))}
        </View>
      )}

      <Text style={styles.disclaimer}>
        This is not a substitute for professional veterinary advice.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    borderLeftWidth: 4,
    padding: theme.spacing.md,
    marginHorizontal: theme.spacing.md,
    marginBottom: theme.spacing.sm,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.sm,
  },
  badge: {
    width: 40, height: 40, borderRadius: 20,
    justifyContent: 'center', alignItems: 'center',
  },
  urgency: { ...theme.typography.h3, flex: 1 },
  summary: {
    ...theme.typography.body,
    color: theme.colors.textPrimary,
    marginBottom: theme.spacing.md,
  },
  recommendations: { marginBottom: theme.spacing.md },
  recRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.xs,
  },
  recText: { ...theme.typography.bodySmall, color: theme.colors.textPrimary, flex: 1 },
  disclaimer: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
    fontStyle: 'italic',
  },
});
```

- [ ] **Step 3: Create SuggestionChips component**

Create `src/components/SuggestionChips.tsx`:

```tsx
import { ScrollView, TouchableOpacity, Text, StyleSheet } from 'react-native';
import { theme } from '../theme';

const SUGGESTIONS = [
  'Vomiting',
  'Not eating',
  'Limping',
  'Scratching a lot',
  'Seems tired',
  'Diarrhea',
  'Coughing',
  'Swelling',
];

interface Props {
  onSelect: (text: string) => void;
}

export function SuggestionChips({ onSelect }: Props) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.container}
    >
      {SUGGESTIONS.map((text) => (
        <TouchableOpacity
          key={text}
          style={styles.chip}
          onPress={() => onSelect(text)}
          activeOpacity={0.7}
        >
          <Text style={styles.chipText}>{text}</Text>
        </TouchableOpacity>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    gap: theme.spacing.sm,
  },
  chip: {
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.borderRadius.full,
    backgroundColor: '#FEF0EC',
    borderWidth: 1,
    borderColor: theme.colors.primary,
  },
  chipText: {
    ...theme.typography.bodySmall,
    color: theme.colors.primary,
    fontWeight: '500',
  },
});
```

- [ ] **Step 4: Commit**

```bash
git add src/components/ChatBubble.tsx src/components/DiagnosisCard.tsx src/components/SuggestionChips.tsx
git commit -m "feat: add ChatBubble, DiagnosisCard, and SuggestionChips components"
```

---

### Task 3: Checker Screen with AI Chat + Questionnaire Fallback

**Files:**
- Modify: `app/(tabs)/checker.tsx`

This is the big one. The screen becomes a state machine with three modes: `select_pet`, `chat`, and `questionnaire`. The existing questionnaire code stays intact inside the `questionnaire` mode.

- [ ] **Step 1: Replace the checker screen**

Replace the entire contents of `app/(tabs)/checker.tsx` with:

```tsx
import { useState, useCallback, useRef } from 'react';
import {
  View, Text, TouchableOpacity, ScrollView, StyleSheet, Alert,
  TextInput, FlatList, ActivityIndicator, KeyboardAvoidingView, Platform,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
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
            <Text style={styles.petBarEmoji}>
              {ANIMAL_TYPES.find((a) => a.value === selectedPet?.animal_type)?.icon}
            </Text>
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
  optionEmoji: { fontSize: 32 },
  optionTitle: { ...theme.typography.body, fontWeight: '600', color: theme.colors.textPrimary },
  optionSub: { ...theme.typography.bodySmall, color: theme.colors.textSecondary },

  // Chat mode
  petBar: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: theme.spacing.md, paddingVertical: theme.spacing.sm,
    backgroundColor: theme.colors.surface, borderBottomWidth: 1, borderBottomColor: theme.colors.border,
  },
  petBarLeft: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm, flex: 1 },
  petBarEmoji: { fontSize: 20 },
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
```

- [ ] **Step 2: Run all tests to verify nothing broke**

```bash
cd /Users/bnelson/PersonalDev/novellia-pets
npx jest --no-cache
```

Expected: All 26 tests pass.

- [ ] **Step 3: Commit**

```bash
git add app/\(tabs\)/checker.tsx
git commit -m "feat: add AI-powered symptom checker with Claude chat and questionnaire fallback"
```

---

### Task 4: Add API Key

**Files:**
- Modify: `src/utils/claude.ts`

- [ ] **Step 1: Replace the placeholder API key**

In `src/utils/claude.ts`, replace `'YOUR_API_KEY_HERE'` with the actual Anthropic API key. The user will provide this.

```typescript
const CLAUDE_API_KEY = 'sk-ant-...';  // User provides their key
```

- [ ] **Step 2: Commit**

```bash
git add src/utils/claude.ts
git commit -m "feat: configure Claude API key"
```

**Note to implementer:** Ask the user for their API key before this step. Do NOT commit a real API key without the user providing it.

---

## Self-Review

**Spec coverage:**
- [x] Pet selection as first step — Task 3 (select_pet mode)
- [x] AI chat with greeting — Task 3 (handleSelectPet builds greeting)
- [x] Pet context in system prompt (name, breed, age, allergies, meds, vaccines) — Task 1 (buildSystemPrompt)
- [x] Suggestion chips before first message — Task 2 + 3
- [x] Free-form text input — Task 3 (inputBar)
- [x] Claude follow-up questions — handled by system prompt instructions
- [x] Diagnosis card with urgency — Task 2 (DiagnosisCard) + Task 3 (parseDiagnosis rendering)
- [x] Continue chatting after diagnosis — Task 3 (messages keep accumulating)
- [x] "Skip to Questionnaire" link — Task 3 (petBar skipLink)
- [x] Existing questionnaire preserved — Task 3 (questionnaire mode, all steps intact)
- [x] "Back to AI Chat" from questionnaire — Task 3 (backToChat link)
- [x] Error handling (API failure) — Task 3 (try/catch in handleSendMessage)
- [x] Typing indicator — Task 3 (sending state + ActivityIndicator)
- [x] API key hardcoded — Task 1 + 4
- [x] No chat persistence (in-memory only) — Task 3 (useState, resets on resetAll)
- [x] Model: claude-sonnet-4-6 — Task 1

**Type consistency:** `ChatMessage` used in types.ts, claude.ts, and checker.tsx. `Diagnosis` type exported from claude.ts, imported in DiagnosisCard.tsx. `sendMessage`, `buildSystemPrompt`, `parseDiagnosis`, `getTextBeforeDiagnosis` consistent across definition and usage.

**Placeholder scan:** No TBD/TODO found. API key placeholder is intentional (Task 4 addresses it).
