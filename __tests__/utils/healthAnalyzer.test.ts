import { analyzeHealth } from '../../src/utils/healthAnalyzer';
import type { Pet, Vaccine, Allergy, Medication } from '../../src/types';

function makePet(overrides: Partial<Pet> = {}): Pet {
  return {
    id: 1, user_id: 1, name: 'Buddy', animal_type: 'dog', breed: 'Golden Retriever',
    date_of_birth: '2020-01-15', photo_uri: null,
    created_at: '2024-01-01', updated_at: '2024-01-01',
    ...overrides,
  };
}

function makeVaccine(overrides: Partial<Vaccine> = {}): Vaccine {
  return {
    id: 1, pet_id: 1, name: 'Rabies', date_administered: '2024-01-15',
    notification_id: null, created_at: '2024-01-15',
    ...overrides,
  };
}

describe('healthAnalyzer', () => {
  test('returns friendly prompt when pet has zero vaccine records', () => {
    const pet = makePet();
    const insights = analyzeHealth(pet, [], [], [], []);
    expect(insights.length).toBe(1);
    expect(insights[0].type).toBe('vaccine_missing');
    expect(insights[0].title).toContain('records');
  });

  test('detects overdue vaccine', () => {
    const pet = makePet();
    const twoYearsAgo = new Date();
    twoYearsAgo.setFullYear(twoYearsAgo.getFullYear() - 2);
    const vaccine = makeVaccine({ name: 'Rabies', date_administered: twoYearsAgo.toISOString().split('T')[0] });
    const insights = analyzeHealth(pet, [vaccine], [], [], []);
    const overdueInsight = insights.find((i) => i.type === 'vaccine_overdue');
    expect(overdueInsight).toBeDefined();
    expect(overdueInsight!.priority).toBe('urgent');
    expect(overdueInsight!.key).toContain('rabies');
  });

  test('detects missing core vaccine', () => {
    const pet = makePet();
    const recentVaccine = makeVaccine({ name: 'Rabies', date_administered: new Date().toISOString().split('T')[0] });
    const insights = analyzeHealth(pet, [recentVaccine], [], [], []);
    const missingDHPP = insights.find((i) => i.key === 'vaccine_missing_dhpp');
    expect(missingDHPP).toBeDefined();
    expect(missingDHPP!.priority).toBe('high');
  });

  test('filters out dismissed alerts', () => {
    const pet = makePet();
    const recentVaccine = makeVaccine({ name: 'Rabies', date_administered: new Date().toISOString().split('T')[0] });
    const all = analyzeHealth(pet, [recentVaccine], [], [], []);
    const dismissed = analyzeHealth(pet, [recentVaccine], [], [], ['vaccine_missing_dhpp']);
    expect(dismissed.length).toBeLessThan(all.length);
    expect(dismissed.find((i) => i.key === 'vaccine_missing_dhpp')).toBeUndefined();
  });

  test('skips age-dependent insights when no date of birth', () => {
    const pet = makePet({ date_of_birth: null });
    const vaccine = makeVaccine({ name: 'Rabies', date_administered: new Date().toISOString().split('T')[0] });
    const insights = analyzeHealth(pet, [vaccine], [], [], []);
    const ageInsights = insights.filter((i) => i.type === 'age_milestone' || i.type === 'screening_due');
    expect(ageInsights.length).toBe(0);
  });

  test('generates breed screening alerts for matching breed and age', () => {
    const sevenYearOldDOB = new Date();
    sevenYearOldDOB.setFullYear(sevenYearOldDOB.getFullYear() - 8);
    const pet = makePet({ breed: 'Golden Retriever', date_of_birth: sevenYearOldDOB.toISOString().split('T')[0] });
    const vaccine = makeVaccine({ name: 'Rabies', date_administered: new Date().toISOString().split('T')[0] });
    const insights = analyzeHealth(pet, [vaccine], [], [], []);
    const screeningInsight = insights.find((i) => i.type === 'screening_due' || i.type === 'age_milestone');
    expect(screeningInsight).toBeDefined();
  });

  test('returns all-clear when everything is up to date', () => {
    const youngPet = makePet({ breed: 'Unknown Breed', date_of_birth: new Date().toISOString().split('T')[0] });
    const today = new Date().toISOString().split('T')[0];
    const vaccines = [
      makeVaccine({ id: 1, name: 'Rabies', date_administered: today }),
      makeVaccine({ id: 2, name: 'DHPP', date_administered: today }),
    ];
    const insights = analyzeHealth(youngPet, vaccines, [], [], []);
    const actionableInsights = insights.filter((i) => i.priority === 'urgent' || i.priority === 'high');
    expect(actionableInsights.length).toBe(0);
  });

  test('insights are sorted by priority', () => {
    const pet = makePet();
    const twoYearsAgo = new Date();
    twoYearsAgo.setFullYear(twoYearsAgo.getFullYear() - 2);
    const vaccine = makeVaccine({ name: 'Rabies', date_administered: twoYearsAgo.toISOString().split('T')[0] });
    const insights = analyzeHealth(pet, [vaccine], [], [], []);
    const priorities = insights.map((i) => i.priority);
    const priorityOrder = { urgent: 0, high: 1, medium: 2, low: 3 };
    for (let i = 1; i < priorities.length; i++) {
      expect(priorityOrder[priorities[i]]).toBeGreaterThanOrEqual(priorityOrder[priorities[i - 1]]);
    }
  });

  test('actionParams includes petId and prefillName for vaccine actions', () => {
    const pet = makePet({ id: 42 });
    const vaccine = makeVaccine({ name: 'Rabies', date_administered: new Date().toISOString().split('T')[0] });
    const insights = analyzeHealth(pet, [vaccine], [], [], []);
    const missingVaccine = insights.find((i) => i.actionType === 'add_vaccine');
    if (missingVaccine) {
      expect(missingVaccine.actionParams?.petId).toBe(42);
      expect(missingVaccine.actionParams?.prefillName).toBeTruthy();
    }
  });
});
