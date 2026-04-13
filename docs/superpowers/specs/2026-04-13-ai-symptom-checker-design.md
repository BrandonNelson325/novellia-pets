# AI-Powered Symptom Checker -- Design Spec

## Goal

Replace the symptom checker's front door with a Claude-powered conversational AI that takes free-form text about pet symptoms, asks intelligent follow-ups, and produces a diagnosis with urgency assessment. The existing step-by-step questionnaire remains as a "Skip to Questionnaire" fallback.

## Overview

After selecting a pet, the user enters a chat interface. The pet's full profile (breed, age, allergies, medications, vaccine history) is pre-loaded into Claude's system prompt so the AI gives breed-aware, history-aware responses. Claude follows a veterinary triage protocol: gather symptoms, assess duration/severity, check for red flags, then deliver a color-coded urgency assessment with recommendations. The user can continue chatting after the diagnosis.

---

## User Flow

1. **Select pet** -- tap a pet from the list (same as current wizard)
2. **AI Chat screen** opens with greeting: "Hi! I'm here to help with [pet name]. What symptoms are you seeing?" and suggestion chips below
3. **User types or taps a chip** -- free-form description
4. **Claude analyzes** against baseline needs (symptoms, duration, severity, red flags). Asks follow-ups for missing info, one question at a time.
5. **Diagnosis card** appears when Claude has enough info -- urgency level, summary, recommendations
6. **User can keep chatting** or tap "Done" to exit
7. **"Skip to Questionnaire"** link available throughout -- navigates to the existing step-by-step wizard for that pet

---

## Claude API Integration

### API Client (`src/utils/claude.ts`)

Single function:

```typescript
async function sendMessage(
  messages: ChatMessage[],
  systemPrompt: string
): Promise<string>
```

- Calls the Anthropic Messages API directly via fetch (no SDK needed for a single endpoint)
- Model: `claude-sonnet-4-6`
- API key: hardcoded constant in the file (demo only)
- No streaming -- returns the full response text
- Timeout: 30 seconds

### System Prompt

Built dynamically from the pet's data:

```
You are a veterinary health assistant for the Novellia Pets app. You are helping
assess symptoms for a pet with the following profile:

Name: {pet.name}
Species: {pet.animal_type}
Breed: {pet.breed || 'Unknown'}
Age: {calculated from pet.date_of_birth, or 'Unknown'}
Known allergies: {list from allergies table, or 'None recorded'}
Current medications: {list from medications table, or 'None recorded'}
Vaccination history: {list from vaccines table, or 'None recorded'}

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

After giving your assessment, ask if they have any other questions.
```

### Message History

- Stored in component state as `ChatMessage[]` (not persisted to DB)
- Each exchange appends a user message and assistant response
- Full history sent with each API call so Claude has conversation context
- Reset when navigating away from the screen

---

## Chat UI

### Screen State Machine

The checker tab has three modes:

- `select_pet` -- pet selection list (reused from current wizard)
- `chat` -- AI conversation
- `questionnaire` -- existing step-by-step wizard (fallback)

### Chat Screen Layout (top to bottom)

1. **Pet info bar** -- small strip: "{icon} Buddy -- Golden Retriever, 5 yr"
2. **"Skip to Questionnaire" link** -- right-aligned in the pet info bar
3. **Message list** -- FlatList of chat bubbles, auto-scrolls to bottom
4. **Typing indicator** -- three animated dots shown while waiting for Claude's response
5. **Suggestion chips** -- shown only before the first message is sent ("Vomiting", "Not eating", "Limping", "Scratching a lot", "Seems tired")
6. **Input bar** -- TextInput + send button, pinned to bottom above keyboard

### Message Bubble Styles

- **User messages**: right-aligned, primary orange background, white text
- **AI messages**: left-aligned, white/surface background, dark text
- **Diagnosis card**: when AI response contains "URGENCY:", render a special styled card with color-coded urgency badge (red/orange/yellow/green), bold summary, bulleted recommendations

### Diagnosis Detection

Simple string parsing on the AI response:

```typescript
function parseDiagnosis(text: string): Diagnosis | null {
  if (!text.includes('URGENCY:')) return null;
  // Extract urgency level, summary, and recommendations
  // Return structured object for DiagnosisCard rendering
}
```

If the response contains a diagnosis, render the DiagnosisCard component. The rest of the text (if any) renders as a normal bubble above/below the card.

---

## Components

### `src/utils/claude.ts`
- `CLAUDE_API_KEY` constant (hardcoded)
- `buildSystemPrompt(pet, vaccines, allergies, medications)` -- constructs the system prompt
- `sendMessage(messages, systemPrompt)` -- calls Anthropic API, returns response text

### `src/components/ChatBubble.tsx`
- Props: `message: ChatMessage`, `isUser: boolean`
- Renders right-aligned orange bubble (user) or left-aligned white bubble (AI)

### `src/components/DiagnosisCard.tsx`
- Props: `urgency: string`, `summary: string`, `recommendations: string[]`
- Color-coded card matching existing urgency colors (red/orange/yellow/green)

### `src/components/SuggestionChips.tsx`
- Props: `onSelect: (text: string) => void`
- Horizontal scrollable row of tappable chips
- Hidden after first message is sent

### `src/types.ts` addition

```typescript
interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}
```

---

## Error Handling

- **API timeout/failure**: Show an error bubble: "Sorry, I couldn't connect. Please try again or use the questionnaire." with a retry button.
- **No internet**: Same error message. The "Skip to Questionnaire" fallback works offline since it's all local logic.
- **API key invalid**: Same error pattern. No special handling needed for demo.

---

## Files Summary

**Create:**
- `src/utils/claude.ts` -- API client + system prompt builder
- `src/components/ChatBubble.tsx` -- message bubbles
- `src/components/DiagnosisCard.tsx` -- urgency assessment card
- `src/components/SuggestionChips.tsx` -- suggestion chips

**Modify:**
- `app/(tabs)/checker.tsx` -- replace with pet selection + chat + questionnaire modes
- `src/types.ts` -- add ChatMessage interface
