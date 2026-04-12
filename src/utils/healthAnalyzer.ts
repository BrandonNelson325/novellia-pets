import type { Pet, Vaccine, Allergy, Medication, HealthInsight, AnimalType } from '../types';
import { getVaccineSchedules, getAgeMilestones, LARGE_DOG_BREEDS } from '../data/vaccineSchedules';
import { getBreedRisks } from '../data/breedHealthRisks';

const PRIORITY_ORDER = { urgent: 0, high: 1, medium: 2, low: 3 };
const MS_PER_DAY = 1000 * 60 * 60 * 24;

function daysSince(dateStr: string): number {
  return Math.floor((Date.now() - new Date(dateStr).getTime()) / MS_PER_DAY);
}

function petAgeYears(dob: string): number {
  const born = new Date(dob);
  const now = new Date();
  let age = now.getFullYear() - born.getFullYear();
  const monthDiff = now.getMonth() - born.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < born.getDate())) age--;
  return age;
}

function petAgeWeeks(dob: string): number {
  return Math.floor(daysSince(dob) / 7);
}

function normalize(name: string): string {
  return name.toLowerCase().trim();
}

function findVaccineByName(vaccines: Vaccine[], scheduleName: string): Vaccine | undefined {
  const target = normalize(scheduleName);
  return vaccines
    .filter((v) => normalize(v.name).includes(target) || target.includes(normalize(v.name)))
    .sort((a, b) => new Date(b.date_administered).getTime() - new Date(a.date_administered).getTime())[0];
}

function isLargeBreed(breed: string): boolean {
  return LARGE_DOG_BREEDS.includes(normalize(breed));
}

export function analyzeHealth(
  pet: Pet,
  vaccines: Vaccine[],
  _allergies: Allergy[],
  _medications: Medication[],
  dismissedKeys: string[]
): HealthInsight[] {
  const insights: HealthInsight[] = [];
  const schedules = getVaccineSchedules(pet.animal_type);

  // Step 1: Record completeness check
  if (vaccines.length === 0) {
    insights.push({
      key: 'no_vaccine_records',
      type: 'vaccine_missing',
      priority: 'medium',
      title: 'Add your vaccination records',
      description: `Add ${pet.name}'s vaccination history to get personalized health insights and reminders.`,
      actionType: 'info_only',
      actionLabel: 'Got it',
      actionParams: { petId: pet.id },
    });
    return filterAndSort(insights, dismissedKeys);
  }

  // Step 2: Vaccine overdue
  for (const schedule of schedules) {
    if (schedule.intervalDays === 0) continue;
    const match = findVaccineByName(vaccines, schedule.name);
    if (match) {
      const days = daysSince(match.date_administered);
      const overdueDays = days - schedule.intervalDays;
      if (overdueDays > 0) {
        const monthsOverdue = Math.floor(overdueDays / 30);
        insights.push({
          key: `vaccine_overdue_${normalize(schedule.name)}`,
          type: 'vaccine_overdue',
          priority: overdueDays > 60 ? 'urgent' : 'high',
          title: `${schedule.name} Vaccine Overdue`,
          description: `Last administered ${Math.floor(days / 30)} months ago. Recommended every ${Math.floor(schedule.intervalDays / 365)} year${schedule.intervalDays > 365 ? 's' : ''}. ${monthsOverdue > 0 ? `Overdue by ~${monthsOverdue} month${monthsOverdue !== 1 ? 's' : ''}.` : ''}`,
          actionType: 'add_vaccine',
          actionLabel: `Add ${schedule.name} Vaccine`,
          actionParams: { petId: pet.id, prefillName: schedule.name },
        });
      }
    }
  }

  // Step 3: Core vaccines missing
  const requiredSchedules = schedules.filter((s) => s.required);
  for (const schedule of requiredSchedules) {
    const match = findVaccineByName(vaccines, schedule.name);
    if (!match) {
      insights.push({
        key: `vaccine_missing_${normalize(schedule.name)}`,
        type: 'vaccine_missing',
        priority: 'high',
        title: `No ${schedule.name} Vaccine on Record`,
        description: `${schedule.name} is ${schedule.required ? 'required' : 'recommended'} for all ${pet.animal_type}s. ${schedule.description}`,
        actionType: 'add_vaccine',
        actionLabel: `Add ${schedule.name} Vaccine`,
        actionParams: { petId: pet.id, prefillName: schedule.name },
      });
    }
  }

  // Steps 4-7 require date of birth
  if (!pet.date_of_birth) {
    return filterAndSort(insights, dismissedKeys);
  }

  const ageYears = petAgeYears(pet.date_of_birth);
  const ageWeeks = petAgeWeeks(pet.date_of_birth);

  // Step 4: Puppy/kitten series
  if (ageWeeks < 52) {
    for (const schedule of schedules) {
      if (!schedule.puppySeriesWeeks) continue;
      for (const weekTarget of schedule.puppySeriesWeeks) {
        if (ageWeeks >= weekTarget) {
          const doseCount = vaccines.filter(
            (v) => normalize(v.name).includes(normalize(schedule.name)) || normalize(schedule.name).includes(normalize(v.name))
          ).length;
          const dosesNeeded = schedule.puppySeriesWeeks.filter((w) => ageWeeks >= w).length;
          if (doseCount < dosesNeeded) {
            insights.push({
              key: `puppy_series_${normalize(schedule.name)}_dose${dosesNeeded}`,
              type: 'vaccine_missing',
              priority: 'high',
              title: `${schedule.name} Series — Dose ${dosesNeeded} Due`,
              description: `${pet.name} is ${ageWeeks} weeks old and should have ${dosesNeeded} dose${dosesNeeded > 1 ? 's' : ''} of ${schedule.name} by now. ${doseCount} recorded.`,
              actionType: 'add_vaccine',
              actionLabel: `Add ${schedule.name} Dose`,
              actionParams: { petId: pet.id, prefillName: schedule.name },
            });
            break;
          }
        }
      }
    }
  }

  // Step 5: Breed-specific screenings
  if (pet.breed) {
    const breedRisks = getBreedRisks(pet.animal_type, pet.breed);
    if (breedRisks) {
      for (const risk of breedRisks) {
        const ageMatch = risk.screening.match(/(?:after age|at age|at|after)\s+(\d+)/i);
        if (ageMatch) {
          const triggerAge = parseInt(ageMatch[1], 10);
          if (ageYears >= triggerAge) {
            insights.push({
              key: `screening_${normalize(risk.condition)}_age_${triggerAge}`,
              type: 'screening_due',
              priority: 'medium',
              title: `${risk.condition} Screening Recommended`,
              description: `${pet.breed}s are prone to ${risk.condition.toLowerCase()}. ${risk.screening}. ${pet.name} is ${ageYears} years old.`,
              actionType: 'schedule_vet',
              actionLabel: 'Discussed with Vet',
              actionParams: { petId: pet.id },
            });
          }
        }
      }
    }
  }

  // Step 6: Age milestones
  const milestones = getAgeMilestones(pet.animal_type);
  for (const milestone of milestones) {
    if (milestone.sizeCategory && pet.animal_type === 'dog') {
      const petIsLarge = isLargeBreed(pet.breed);
      if ((milestone.sizeCategory === 'large' && !petIsLarge) ||
          (milestone.sizeCategory === 'small' && petIsLarge)) {
        continue;
      }
    }
    if (ageYears >= milestone.ageYears) {
      insights.push({
        key: `milestone_${normalize(milestone.title)}_${milestone.ageYears}`,
        type: 'age_milestone',
        priority: 'medium',
        title: milestone.title,
        description: `${milestone.description} Recommended: ${milestone.screenings.join(', ')}.`,
        actionType: 'schedule_vet',
        actionLabel: 'Discussed with Vet',
        actionParams: { petId: pet.id },
      });
    }
  }

  // Step 7: Breed risk awareness (low priority, only if not already covered)
  if (pet.breed) {
    const breedRisks = getBreedRisks(pet.animal_type, pet.breed);
    if (breedRisks) {
      for (const risk of breedRisks) {
        const existingKey = insights.find(
          (i) => i.key.includes(normalize(risk.condition))
        );
        if (!existingKey) {
          insights.push({
            key: `breed_watch_${normalize(risk.condition)}`,
            type: 'breed_watch',
            priority: 'low',
            title: `Breed Risk: ${risk.condition}`,
            description: `${pet.breed}s are predisposed to ${risk.condition.toLowerCase()}. ${risk.description}`,
            actionType: 'info_only',
            actionLabel: 'Got it',
            actionParams: { petId: pet.id },
          });
        }
      }
    }
  }

  return filterAndSort(insights, dismissedKeys);
}

function filterAndSort(insights: HealthInsight[], dismissedKeys: string[]): HealthInsight[] {
  // Deduplicate by key (keep highest priority)
  const seen = new Map<string, HealthInsight>();
  for (const insight of insights) {
    const existing = seen.get(insight.key);
    if (!existing || PRIORITY_ORDER[insight.priority] < PRIORITY_ORDER[existing.priority]) {
      seen.set(insight.key, insight);
    }
  }

  return Array.from(seen.values())
    .filter((i) => !dismissedKeys.includes(i.key))
    .sort((a, b) => PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority]);
}
