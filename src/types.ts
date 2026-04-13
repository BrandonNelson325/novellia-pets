export type AnimalType = 'dog' | 'cat' | 'bird' | 'monkey';

export const ANIMAL_TYPES: { label: string; value: AnimalType; icon: string }[] = [
  { label: 'Dog', value: 'dog', icon: '🐕' },
  { label: 'Cat', value: 'cat', icon: '🐈' },
  { label: 'Bird', value: 'bird', icon: '🐦' },
  { label: 'Monkey', value: 'monkey', icon: '🐒' },
];

export type Severity = 'mild' | 'severe';

export const REACTIONS = [
  'Hives',
  'Rash',
  'Swelling',
  'Vomiting',
  'Diarrhea',
  'Sneezing',
  'Itching',
  'Hair Loss',
  'Lethargy',
  'Difficulty Breathing',
] as const;

export type Reaction = (typeof REACTIONS)[number];

export const SECURITY_QUESTIONS = [
  'What was the name of your first pet?',
  'What city were you born in?',
  'What is your mother\'s maiden name?',
  'What was the name of your elementary school?',
  'What is your favorite movie?',
] as const;

export interface User {
  id: number;
  email: string;
  password_hash: string;
  security_question: string;
  security_answer_hash: string;
  display_name: string;
  phone: string;
  created_at: string;
}

export interface Pet {
  id: number;
  user_id: number;
  name: string;
  animal_type: AnimalType;
  breed: string;
  date_of_birth: string | null;
  photo_uri: string | null;
  created_at: string;
  updated_at: string;
}

export interface Vaccine {
  id: number;
  pet_id: number;
  name: string;
  date_administered: string;
  notification_id: string | null;
  created_at: string;
}

export interface Allergy {
  id: number;
  pet_id: number;
  name: string;
  severity: Severity;
  reactions: string;
  created_at: string;
}

export interface Medication {
  id: number;
  pet_id: number;
  name: string;
  dosage: string;
  instructions: string;
  created_at: string;
}

export interface Document {
  id: number;
  pet_id: number;
  name: string;
  file_uri: string;
  file_type: 'photo' | 'pdf';
  created_at: string;
}

export interface HealthInsight {
  key: string;
  type: 'vaccine_overdue' | 'vaccine_missing' | 'screening_due' | 'age_milestone' | 'breed_watch';
  priority: 'urgent' | 'high' | 'medium' | 'low';
  title: string;
  description: string;
  actionType: 'add_vaccine' | 'schedule_vet' | 'add_record' | 'info_only';
  actionLabel: string;
  actionParams?: { petId: number; prefillName?: string };
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}
