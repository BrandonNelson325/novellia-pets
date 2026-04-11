import {
  calculateUrgency,
  getSymptomsByAnimalType,
  URGENCY_LEVELS,
  type SymptomSelection,
} from '../../src/data/symptomChecker';

describe('symptom checker', () => {
  test('getSymptomsByAnimalType returns symptoms for dogs', () => {
    const symptoms = getSymptomsByAnimalType('dog');
    expect(symptoms.length).toBeGreaterThan(0);
    symptoms.forEach((s) => {
      expect(s.animalTypes).toContain('dog');
    });
  });

  test('getSymptomsByAnimalType returns symptoms for all types', () => {
    for (const type of ['dog', 'cat', 'bird', 'monkey'] as const) {
      const symptoms = getSymptomsByAnimalType(type);
      expect(symptoms.length).toBeGreaterThan(0);
    }
  });

  test('calculateUrgency returns "monitor" for mild, short-duration symptoms', () => {
    const selection: SymptomSelection = {
      symptoms: ['scratching'],
      duration: 'just_started',
      severity: 'mild',
      redFlags: [],
    };
    const result = calculateUrgency(selection);
    expect(result.level).toBe('monitor');
  });

  test('calculateUrgency returns "emergency" when red flags are present', () => {
    const selection: SymptomSelection = {
      symptoms: ['vomiting'],
      duration: 'hours',
      severity: 'moderate',
      redFlags: ['seizures'],
    };
    const result = calculateUrgency(selection);
    expect(result.level).toBe('emergency');
  });

  test('calculateUrgency returns higher urgency for severe, long-duration symptoms', () => {
    const selection: SymptomSelection = {
      symptoms: ['vomiting', 'lethargy', 'loss_of_appetite'],
      duration: 'days',
      severity: 'severe',
      redFlags: [],
    };
    const result = calculateUrgency(selection);
    expect(['see_vet_soon', 'emergency']).toContain(result.level);
  });

  test('urgency result includes title, description, and tips', () => {
    const selection: SymptomSelection = {
      symptoms: ['coughing'],
      duration: 'hours',
      severity: 'mild',
      redFlags: [],
    };
    const result = calculateUrgency(selection);
    expect(result.title).toBeTruthy();
    expect(result.description).toBeTruthy();
    expect(result.tips.length).toBeGreaterThan(0);
  });
});
