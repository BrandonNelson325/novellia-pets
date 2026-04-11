import type { AnimalType } from '../types';

export interface HealthRisk {
  condition: string;
  description: string;
  screening: string;
}

export interface BreedRisks {
  breed: string;
  risks: HealthRisk[];
}

const DOG_BREEDS: BreedRisks[] = [
  {
    breed: 'Labrador Retriever',
    risks: [
      { condition: 'Hip Dysplasia', description: 'Abnormal hip joint development causing pain and arthritis.', screening: 'X-ray screening at 1-2 years' },
      { condition: 'Obesity', description: 'Labs are prone to weight gain. Obesity increases risk of joint disease and diabetes.', screening: 'Regular weight checks and body condition scoring' },
      { condition: 'Progressive Retinal Atrophy', description: 'Gradual vision loss leading to blindness.', screening: 'Annual eye exams by veterinary ophthalmologist' },
    ],
  },
  {
    breed: 'German Shepherd',
    risks: [
      { condition: 'Hip Dysplasia', description: 'Very common in the breed. Can cause severe lameness.', screening: 'OFA or PennHIP evaluation at 2 years' },
      { condition: 'Degenerative Myelopathy', description: 'Progressive spinal cord disease affecting hind legs.', screening: 'DNA test available; monitor mobility after age 7' },
      { condition: 'Bloat (GDV)', description: 'Life-threatening stomach twisting. Deep-chested breeds at higher risk.', screening: 'Discuss prophylactic gastropexy with vet' },
    ],
  },
  {
    breed: 'Golden Retriever',
    risks: [
      { condition: 'Cancer', description: 'Golden Retrievers have higher cancer rates than most breeds, particularly hemangiosarcoma and lymphoma.', screening: 'Biannual vet exams after age 6; watch for lumps' },
      { condition: 'Hip Dysplasia', description: 'Common joint condition causing pain and reduced mobility.', screening: 'OFA evaluation at 2 years' },
      { condition: 'Heart Disease', description: 'Subvalvular aortic stenosis is seen in the breed.', screening: 'Cardiac auscultation at annual checkups' },
    ],
  },
  {
    breed: 'French Bulldog',
    risks: [
      { condition: 'Brachycephalic Syndrome', description: 'Breathing difficulties due to flat face anatomy.', screening: 'Monitor for snoring, exercise intolerance, overheating' },
      { condition: 'Spinal Issues (IVDD)', description: 'Intervertebral disc disease causing back pain or paralysis.', screening: 'Avoid excessive jumping; vet check if signs of pain' },
      { condition: 'Skin Allergies', description: 'Prone to environmental and food allergies causing itching.', screening: 'Skin checks; allergy testing if chronic scratching' },
    ],
  },
  {
    breed: 'Bulldog',
    risks: [
      { condition: 'Brachycephalic Syndrome', description: 'Severe breathing issues common in the breed.', screening: 'Airway evaluation; avoid heat and strenuous exercise' },
      { condition: 'Cherry Eye', description: 'Prolapse of the third eyelid gland.', screening: 'Visual inspection; surgical correction if needed' },
      { condition: 'Joint Problems', description: 'Hip and elbow dysplasia are common.', screening: 'Joint evaluation at annual checkups' },
    ],
  },
  {
    breed: 'Poodle',
    risks: [
      { condition: 'Addison\'s Disease', description: 'Adrenal gland insufficiency causing lethargy and digestive issues.', screening: 'ACTH stimulation test if symptoms appear' },
      { condition: 'Bloat (GDV)', description: 'Standard Poodles at risk for stomach torsion.', screening: 'Feed smaller meals; discuss gastropexy' },
      { condition: 'Epilepsy', description: 'Idiopathic seizures more common in Poodles.', screening: 'Neurological exam if seizures occur' },
    ],
  },
  {
    breed: 'Beagle',
    risks: [
      { condition: 'Epilepsy', description: 'One of the most commonly affected breeds.', screening: 'Neurological monitoring; medication if seizures recur' },
      { condition: 'Hypothyroidism', description: 'Low thyroid hormone causing weight gain and skin issues.', screening: 'Thyroid panel blood test annually after age 4' },
      { condition: 'Intervertebral Disc Disease', description: 'Back problems due to their long spine.', screening: 'Monitor for signs of back pain; limit jumping' },
    ],
  },
  {
    breed: 'Dachshund',
    risks: [
      { condition: 'IVDD', description: 'Extremely high risk due to long body. Can cause paralysis.', screening: 'Prevent jumping; ramps for furniture; annual spinal check' },
      { condition: 'Obesity', description: 'Extra weight dramatically increases IVDD risk.', screening: 'Strict weight management; regular weigh-ins' },
      { condition: 'Dental Disease', description: 'Small mouths prone to crowding and decay.', screening: 'Annual dental cleanings; daily tooth brushing' },
    ],
  },
  {
    breed: 'Chihuahua',
    risks: [
      { condition: 'Patellar Luxation', description: 'Kneecap dislocation causing lameness.', screening: 'Orthopedic exam at annual checkup' },
      { condition: 'Heart Disease', description: 'Mitral valve disease is common in small breeds.', screening: 'Cardiac auscultation; echocardiogram if murmur detected' },
      { condition: 'Hypoglycemia', description: 'Low blood sugar, especially in puppies.', screening: 'Frequent small meals; monitor for lethargy' },
    ],
  },
  {
    breed: 'Boxer',
    risks: [
      { condition: 'Cancer', description: 'High rates of mast cell tumors and lymphoma.', screening: 'Regular skin checks; biopsy any new lumps' },
      { condition: 'Heart Disease (ARVC)', description: 'Arrhythmogenic right ventricular cardiomyopathy.', screening: 'Annual cardiac screening with Holter monitor' },
      { condition: 'Hip Dysplasia', description: 'Moderate risk in the breed.', screening: 'OFA evaluation' },
    ],
  },
];

const CAT_BREEDS: BreedRisks[] = [
  {
    breed: 'Persian',
    risks: [
      { condition: 'Polycystic Kidney Disease (PKD)', description: 'Hereditary cysts in kidneys leading to kidney failure.', screening: 'Ultrasound screening; DNA test available' },
      { condition: 'Breathing Issues', description: 'Brachycephalic anatomy causes respiratory difficulty.', screening: 'Monitor for snoring and labored breathing' },
      { condition: 'Eye Problems', description: 'Excessive tearing and corneal ulcers due to flat face.', screening: 'Daily eye cleaning; vet exam if discharge changes' },
    ],
  },
  {
    breed: 'Maine Coon',
    risks: [
      { condition: 'Hypertrophic Cardiomyopathy (HCM)', description: 'Most common heart disease in cats; thickening of heart walls.', screening: 'Echocardiogram annually; DNA test for MyBPC3 mutation' },
      { condition: 'Hip Dysplasia', description: 'More common in large cat breeds.', screening: 'X-ray if signs of lameness or difficulty jumping' },
      { condition: 'Spinal Muscular Atrophy', description: 'Genetic condition causing muscle weakness.', screening: 'DNA test available; watch for weakness in kittens' },
    ],
  },
  {
    breed: 'Siamese',
    risks: [
      { condition: 'Amyloidosis', description: 'Abnormal protein deposits in organs, especially liver.', screening: 'Regular blood work; liver function monitoring' },
      { condition: 'Respiratory Issues', description: 'Higher rates of asthma and bronchial disease.', screening: 'Monitor breathing; chest X-ray if coughing' },
      { condition: 'Dental Disease', description: 'Prone to gingivitis and tooth resorption.', screening: 'Annual dental exams; daily tooth care' },
    ],
  },
  {
    breed: 'Ragdoll',
    risks: [
      { condition: 'Hypertrophic Cardiomyopathy (HCM)', description: 'Heart muscle thickening; can cause sudden death.', screening: 'Annual echocardiogram; DNA screening' },
      { condition: 'Bladder Stones', description: 'Prone to calcium oxalate stones.', screening: 'Urinalysis annually; monitor water intake' },
      { condition: 'GI Sensitivity', description: 'Sensitive digestion leading to vomiting or IBD.', screening: 'Consistent diet; vet evaluation if chronic issues' },
    ],
  },
  {
    breed: 'Bengal',
    risks: [
      { condition: 'HCM', description: 'Heart disease risk similar to other purebred cats.', screening: 'Echocardiogram screening' },
      { condition: 'Progressive Retinal Atrophy', description: 'Inherited eye disease causing blindness.', screening: 'DNA test available; annual eye exams' },
      { condition: 'Patellar Luxation', description: 'Kneecap dislocation; more common in active breeds.', screening: 'Orthopedic check if lameness observed' },
    ],
  },
];

const BIRD_BREEDS: BreedRisks[] = [
  {
    breed: 'African Grey',
    risks: [
      { condition: 'Feather Plucking', description: 'Stress-related self-destructive behavior.', screening: 'Environmental enrichment; vet eval if persistent' },
      { condition: 'Calcium Deficiency', description: 'Can cause seizures and egg binding.', screening: 'Blood calcium levels; proper diet supplementation' },
      { condition: 'Aspergillosis', description: 'Fungal respiratory infection.', screening: 'Monitor breathing; avoid moldy environments' },
    ],
  },
  {
    breed: 'Cockatiel',
    risks: [
      { condition: 'Night Frights', description: 'Panicked thrashing at night causing injury.', screening: 'Night light in cage area; secure cage placement' },
      { condition: 'Fatty Liver Disease', description: 'From high-seed diets lacking nutrition.', screening: 'Balanced diet with pellets and vegetables' },
      { condition: 'Respiratory Infections', description: 'Sensitive to fumes, dust, and drafts.', screening: 'Avoid non-stick cookware fumes; clean air' },
    ],
  },
  {
    breed: 'Budgerigar',
    risks: [
      { condition: 'Tumors', description: 'Budgies are prone to fatty tumors and kidney tumors.', screening: 'Regular vet exams; watch for lumps or weight changes' },
      { condition: 'Scaly Face Mite', description: 'Parasitic infection causing crusty beak and feet.', screening: 'Visual inspection; treatment with ivermectin' },
      { condition: 'Goiter', description: 'Thyroid enlargement from iodine deficiency.', screening: 'Iodine-supplemented diet or mineral block' },
    ],
  },
];

const MONKEY_BREEDS: BreedRisks[] = [
  {
    breed: 'Capuchin',
    risks: [
      { condition: 'Diabetes', description: 'Very common in captive capuchins due to diet.', screening: 'Annual blood glucose testing; strict diet control' },
      { condition: 'Dental Disease', description: 'Severe dental issues from sugary foods.', screening: 'Regular dental exams; avoid sweets' },
      { condition: 'Metabolic Bone Disease', description: 'From inadequate calcium, vitamin D, and UV exposure.', screening: 'Blood calcium levels; UV lighting required' },
    ],
  },
  {
    breed: 'Marmoset',
    risks: [
      { condition: 'Wasting Syndrome', description: 'Progressive weight loss and muscle wasting.', screening: 'Regular weight monitoring; nutritional assessment' },
      { condition: 'Vitamin D Deficiency', description: 'Critical need for UV-B light exposure.', screening: 'Provide UV-B lighting; blood vitamin D levels' },
      { condition: 'GI Disease', description: 'Inflammatory bowel disease is common.', screening: 'Monitor stool quality; specialist evaluation if changes' },
    ],
  },
  {
    breed: 'Squirrel Monkey',
    risks: [
      { condition: 'Obesity', description: 'Very common in captivity without enough space.', screening: 'Regular weigh-ins; adequate exercise space' },
      { condition: 'Herpes Simplex', description: 'Can be fatal; transmitted from humans.', screening: 'Avoid contact during cold sore outbreaks' },
      { condition: 'Metabolic Bone Disease', description: 'From calcium and vitamin D imbalance.', screening: 'Diet management; UV exposure; blood work' },
    ],
  },
];

const BREED_MAP: Record<AnimalType, BreedRisks[]> = {
  dog: DOG_BREEDS,
  cat: CAT_BREEDS,
  bird: BIRD_BREEDS,
  monkey: MONKEY_BREEDS,
};

export function getBreedRisks(animalType: AnimalType, breed: string): HealthRisk[] | null {
  const breeds = BREED_MAP[animalType];
  const match = breeds.find(
    (b) => b.breed.toLowerCase() === breed.toLowerCase().trim()
  );
  return match?.risks ?? null;
}

export function getAvailableBreeds(animalType: AnimalType): string[] {
  return BREED_MAP[animalType].map((b) => b.breed);
}
