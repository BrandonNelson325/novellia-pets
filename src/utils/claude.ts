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
