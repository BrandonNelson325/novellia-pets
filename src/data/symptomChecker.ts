import type { AnimalType } from '../types';

export interface Symptom {
  id: string;
  label: string;
  category: string;
  baseScore: number;
  animalTypes: AnimalType[];
}

export interface SymptomSelection {
  symptoms: string[];
  duration: 'just_started' | 'hours' | 'one_two_days' | 'three_plus_days' | 'weeks';
  severity: 'mild' | 'moderate' | 'severe';
  redFlags: string[];
}

export interface UrgencyResult {
  level: 'monitor' | 'schedule_vet' | 'see_vet_soon' | 'emergency';
  title: string;
  description: string;
  tips: string[];
}

export const URGENCY_LEVELS = {
  monitor: { min: 0, max: 5 },
  schedule_vet: { min: 6, max: 10 },
  see_vet_soon: { min: 11, max: 15 },
  emergency: { min: 16, max: Infinity },
} as const;

const SYMPTOMS: Symptom[] = [
  { id: 'vomiting', label: 'Vomiting', category: 'Digestive', baseScore: 3, animalTypes: ['dog', 'cat', 'monkey'] },
  { id: 'diarrhea', label: 'Diarrhea', category: 'Digestive', baseScore: 3, animalTypes: ['dog', 'cat', 'bird', 'monkey'] },
  { id: 'loss_of_appetite', label: 'Loss of Appetite', category: 'General', baseScore: 3, animalTypes: ['dog', 'cat', 'bird', 'monkey'] },
  { id: 'lethargy', label: 'Lethargy / Low Energy', category: 'General', baseScore: 4, animalTypes: ['dog', 'cat', 'bird', 'monkey'] },
  { id: 'excessive_thirst', label: 'Excessive Thirst', category: 'General', baseScore: 3, animalTypes: ['dog', 'cat', 'monkey'] },
  { id: 'coughing', label: 'Coughing / Sneezing', category: 'Respiratory', baseScore: 2, animalTypes: ['dog', 'cat', 'bird'] },
  { id: 'difficulty_breathing', label: 'Difficulty Breathing', category: 'Respiratory', baseScore: 6, animalTypes: ['dog', 'cat', 'bird', 'monkey'] },
  { id: 'limping', label: 'Limping / Difficulty Walking', category: 'Mobility', baseScore: 3, animalTypes: ['dog', 'cat', 'monkey'] },
  { id: 'scratching', label: 'Excessive Scratching', category: 'Skin', baseScore: 2, animalTypes: ['dog', 'cat', 'bird', 'monkey'] },
  { id: 'hair_loss', label: 'Hair / Feather Loss', category: 'Skin', baseScore: 2, animalTypes: ['dog', 'cat', 'bird'] },
  { id: 'eye_discharge', label: 'Eye Discharge', category: 'Eyes/Ears', baseScore: 2, animalTypes: ['dog', 'cat', 'bird'] },
  { id: 'ear_problems', label: 'Ear Scratching / Head Shaking', category: 'Eyes/Ears', baseScore: 2, animalTypes: ['dog', 'cat'] },
  { id: 'swelling', label: 'Swelling / Lumps', category: 'General', baseScore: 4, animalTypes: ['dog', 'cat', 'bird', 'monkey'] },
  { id: 'weight_loss', label: 'Unexplained Weight Loss', category: 'General', baseScore: 4, animalTypes: ['dog', 'cat', 'bird', 'monkey'] },
  { id: 'behavioral_change', label: 'Sudden Behavioral Change', category: 'General', baseScore: 3, animalTypes: ['dog', 'cat', 'bird', 'monkey'] },
  { id: 'feather_plucking', label: 'Feather Plucking', category: 'Behavioral', baseScore: 3, animalTypes: ['bird'] },
  { id: 'regurgitation', label: 'Regurgitation', category: 'Digestive', baseScore: 3, animalTypes: ['bird'] },
  { id: 'tail_bobbing', label: 'Tail Bobbing (labored breathing)', category: 'Respiratory', baseScore: 5, animalTypes: ['bird'] },
];

export const RED_FLAGS = [
  { id: 'seizures', label: 'Seizures or Convulsions' },
  { id: 'unconscious', label: 'Unconscious or Unresponsive' },
  { id: 'heavy_bleeding', label: 'Heavy Bleeding' },
  { id: 'suspected_poisoning', label: 'Suspected Poisoning' },
  { id: 'cant_breathe', label: 'Cannot Breathe / Choking' },
  { id: 'bloated_abdomen', label: 'Bloated / Distended Abdomen' },
  { id: 'inability_to_stand', label: 'Unable to Stand or Walk' },
];

const DURATION_MODIFIERS: Record<SymptomSelection['duration'], number> = {
  just_started: 0,
  hours: 1,
  one_two_days: 2,
  three_plus_days: 3,
  weeks: 4,
};

const SEVERITY_MODIFIERS: Record<SymptomSelection['severity'], number> = {
  mild: 0,
  moderate: 2,
  severe: 5,
};

export function getSymptomsByAnimalType(animalType: AnimalType): Symptom[] {
  return SYMPTOMS.filter((s) => s.animalTypes.includes(animalType));
}

export function calculateUrgency(selection: SymptomSelection): UrgencyResult {
  if (selection.redFlags.length > 0) {
    return {
      level: 'emergency',
      title: 'Seek Emergency Care Now',
      description: 'The symptoms you described indicate a potentially life-threatening situation. Please contact an emergency veterinarian immediately.',
      tips: [
        'Call your nearest emergency vet clinic right away.',
        'Keep your pet calm and still during transport.',
        'Do not attempt to give food, water, or medication unless directed by a vet.',
        'Bring any substances your pet may have ingested.',
      ],
    };
  }

  let score = 0;

  for (const symptomId of selection.symptoms) {
    const symptom = SYMPTOMS.find((s) => s.id === symptomId);
    if (symptom) score += symptom.baseScore;
  }

  score += DURATION_MODIFIERS[selection.duration];
  score += SEVERITY_MODIFIERS[selection.severity];

  if (selection.symptoms.length >= 3) score += 2;

  if (score <= URGENCY_LEVELS.monitor.max) {
    return {
      level: 'monitor',
      title: 'Monitor at Home',
      description: 'Based on your description, this appears manageable at home for now. Keep a close eye on your pet and watch for any changes.',
      tips: [
        'Monitor symptoms for the next 24-48 hours.',
        'Ensure fresh water is always available.',
        'Keep your pet comfortable and limit activity.',
        'Note any changes to share with your vet if needed.',
        'If symptoms worsen, contact your vet.',
      ],
    };
  }

  if (score <= URGENCY_LEVELS.schedule_vet.max) {
    return {
      level: 'schedule_vet',
      title: 'Schedule a Vet Visit',
      description: 'These symptoms warrant professional attention within the next few days. Schedule an appointment with your veterinarian.',
      tips: [
        'Call your vet to schedule an appointment within 2-3 days.',
        'Document the symptoms: when they started, frequency, severity.',
        'Take photos or videos of symptoms to show your vet.',
        'Continue monitoring for any worsening.',
        'Maintain normal feeding schedule unless your vet advises otherwise.',
      ],
    };
  }

  if (score <= URGENCY_LEVELS.see_vet_soon.max) {
    return {
      level: 'see_vet_soon',
      title: 'See a Vet Soon',
      description: 'Your pet needs veterinary attention within 24 hours. Contact your vet or an urgent care facility today.',
      tips: [
        'Contact your vet as soon as possible today.',
        'If your regular vet is unavailable, find an urgent care clinic.',
        'Keep your pet calm and restrict activity.',
        'Do not give over-the-counter medications without vet guidance.',
        'Prepare a timeline of symptoms for the vet.',
      ],
    };
  }

  return {
    level: 'emergency',
    title: 'Seek Emergency Care Now',
    description: 'The combination of symptoms you described is serious. Please contact an emergency veterinarian immediately.',
    tips: [
      'Call your nearest emergency vet clinic right away.',
      'Keep your pet calm and still during transport.',
      'Do not attempt to give food, water, or medication unless directed by a vet.',
      'Time is critical — do not delay.',
    ],
  };
}

export const DURATION_OPTIONS = [
  { value: 'just_started' as const, label: 'Just started' },
  { value: 'hours' as const, label: 'A few hours' },
  { value: 'one_two_days' as const, label: '1-2 days' },
  { value: 'three_plus_days' as const, label: '3+ days' },
  { value: 'weeks' as const, label: 'A week or more' },
];

export const SEVERITY_OPTIONS = [
  { value: 'mild' as const, label: 'Mild', description: 'Slight change, pet mostly normal' },
  { value: 'moderate' as const, label: 'Moderate', description: 'Noticeable change in behavior or comfort' },
  { value: 'severe' as const, label: 'Severe', description: 'Clearly in distress or pain' },
];
