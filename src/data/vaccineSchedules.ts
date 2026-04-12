import type { AnimalType } from '../types';

export interface VaccineSchedule {
  name: string;
  required: boolean;
  intervalDays: number;
  firstDoseWeeks?: number;
  puppySeriesWeeks?: number[];
  description: string;
}

export interface AgeMilestone {
  ageYears: number;
  title: string;
  description: string;
  screenings: string[];
  sizeCategory?: 'small' | 'large';
}

const DOG_VACCINES: VaccineSchedule[] = [
  { name: 'Rabies', required: true, intervalDays: 365, firstDoseWeeks: 14, description: 'Required by law in most areas. Protects against rabies virus.' },
  { name: 'DHPP', required: true, intervalDays: 365, firstDoseWeeks: 8, puppySeriesWeeks: [8, 12, 16], description: 'Core combo vaccine: Distemper, Hepatitis, Parainfluenza, Parvovirus.' },
  { name: 'Bordetella', required: false, intervalDays: 365, description: 'Recommended for dogs in contact with other dogs (boarding, parks, daycare).' },
  { name: 'Leptospirosis', required: false, intervalDays: 365, description: 'Recommended in areas with wildlife exposure. Protects against bacterial infection.' },
  { name: 'Canine Influenza', required: false, intervalDays: 365, description: 'Optional. Recommended for dogs frequently in group settings.' },
];

const CAT_VACCINES: VaccineSchedule[] = [
  { name: 'Rabies', required: true, intervalDays: 365, firstDoseWeeks: 14, description: 'Required by law in most areas.' },
  { name: 'FVRCP', required: true, intervalDays: 365, firstDoseWeeks: 8, puppySeriesWeeks: [8, 12, 16], description: 'Core combo: Feline Viral Rhinotracheitis, Calicivirus, Panleukopenia.' },
  { name: 'FeLV', required: false, intervalDays: 365, description: 'Recommended for kittens and outdoor cats. Feline Leukemia Virus.' },
];

const BIRD_VACCINES: VaccineSchedule[] = [
  { name: 'Polyomavirus', required: false, intervalDays: 365, description: 'Recommended for young birds. Initial dose plus booster.' },
];

const MONKEY_VACCINES: VaccineSchedule[] = [
  { name: 'Tetanus', required: false, intervalDays: 1825, description: 'Recommended every 5 years for captive primates.' },
  { name: 'Measles', required: false, intervalDays: 0, description: 'Initial series recommended. Consult an exotic vet for schedule.' },
];

const DOG_MILESTONES: AgeMilestone[] = [
  { ageYears: 7, sizeCategory: 'large', title: 'Senior Wellness (Large Breed)', description: 'Large breed dogs are considered senior at age 7.', screenings: ['Annual bloodwork panel', 'Dental examination', 'Joint and mobility assessment', 'Heart health screening'] },
  { ageYears: 10, sizeCategory: 'small', title: 'Senior Wellness (Small Breed)', description: 'Small breed dogs are considered senior at age 10.', screenings: ['Annual bloodwork panel', 'Dental examination', 'Heart health screening', 'Eye examination'] },
];

const CAT_MILESTONES: AgeMilestone[] = [
  { ageYears: 10, title: 'Senior Wellness', description: 'Cats are considered senior at age 10.', screenings: ['Thyroid panel', 'Kidney function (BUN/Creatinine)', 'Annual bloodwork', 'Blood pressure check'] },
];

const BIRD_MILESTONES: AgeMilestone[] = [
  { ageYears: 1, title: 'Annual Wellness', description: 'Birds should have annual checkups regardless of age.', screenings: ['Physical exam', 'Gram stain', 'Blood panel if recommended by avian vet'] },
];

const MONKEY_MILESTONES: AgeMilestone[] = [
  { ageYears: 3, title: 'Wellness + Dental Baseline', description: 'Primates should begin annual wellness and dental exams by age 3.', screenings: ['Annual wellness exam', 'Dental exam', 'Blood glucose check', 'Vitamin D levels'] },
];

const VACCINE_MAP: Record<AnimalType, VaccineSchedule[]> = {
  dog: DOG_VACCINES,
  cat: CAT_VACCINES,
  bird: BIRD_VACCINES,
  monkey: MONKEY_VACCINES,
};

const MILESTONE_MAP: Record<AnimalType, AgeMilestone[]> = {
  dog: DOG_MILESTONES,
  cat: CAT_MILESTONES,
  bird: BIRD_MILESTONES,
  monkey: MONKEY_MILESTONES,
};

export function getVaccineSchedules(animalType: AnimalType): VaccineSchedule[] {
  return VACCINE_MAP[animalType];
}

export function getAgeMilestones(animalType: AnimalType): AgeMilestone[] {
  return MILESTONE_MAP[animalType];
}

export const LARGE_DOG_BREEDS = [
  'labrador retriever', 'german shepherd', 'golden retriever', 'rottweiler',
  'boxer', 'siberian husky', 'great dane', 'doberman', 'bernese mountain dog',
  'mastiff', 'saint bernard', 'newfoundland', 'irish wolfhound',
];
