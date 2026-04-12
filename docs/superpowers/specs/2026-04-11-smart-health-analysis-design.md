# Smart Health Analysis Engine -- Design Spec

## Goal

Add an intelligent health analysis system that compares each pet's medical records against breed-specific and species-specific recommendations, surfacing actionable insights for overdue vaccines, missing core vaccines, breed-related screenings, and age milestones.

## Overview

A pure-function analysis engine runs on app open and after any pet/record change. It takes a pet's data and records as input, returns prioritized health insights. Insights appear as a banner on the home screen, badge counts on pet cards, and an actionable "Health Insights" section on the pet detail page. Users can act on insights (navigate to pre-filled forms) or dismiss them.

---

## Data Model

### Vaccine Schedules (`src/data/vaccineSchedules.ts`)

Core vaccines by species with recommended intervals and age requirements:

**Dogs:**
- Rabies -- required, every 1-3 years, first dose at 12-16 weeks
- DHPP/DA2PP -- core, annually, puppy series at 6-8, 10-12, 14-16 weeks
- Bordetella -- recommended, annually
- Leptospirosis -- recommended, annually
- Canine Influenza -- optional, annually

**Cats:**
- Rabies -- required, every 1-3 years, first dose at 12-16 weeks
- FVRCP -- core, annually, kitten series at 6-8, 10-12, 14-16 weeks
- FeLV -- recommended for kittens, annually first 2 years

**Birds:**
- Polyomavirus -- recommended, initial + booster
- Psittacosis screening -- annual checkup

**Monkeys:**
- Tetanus -- recommended, every 5 years
- Measles -- recommended, initial series
- TB screening -- annual

### Age Milestones (same file)

- Dogs: Senior at 7yr (large breeds) / 10yr (small breeds) -> annual bloodwork, dental
- Cats: Senior at 10yr -> thyroid, kidney panel annually
- Birds: Annual wellness exam at any age
- Monkeys: Annual wellness + dental starting at age 3

### Breed Screening Ages

Cross-referenced from existing `breedHealthRisks.ts`. Each breed risk's `screening` field contains age-related triggers that the analyzer parses (e.g., "after age 7", "at 2 years", "annually after age 6").

### Database: `dismissed_alerts` table

```sql
CREATE TABLE IF NOT EXISTS dismissed_alerts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  pet_id INTEGER NOT NULL,
  alert_key TEXT NOT NULL,
  dismissed_at TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (pet_id) REFERENCES pets(id) ON DELETE CASCADE,
  UNIQUE(pet_id, alert_key)
);
```

### DB Operations (`src/db/alerts.ts`)

- `getDismissedAlerts(petId)` -- returns string[] of dismissed alert keys
- `dismissAlert(petId, alertKey)` -- inserts into dismissed_alerts (upsert)
- `undismissAlert(petId, alertKey)` -- deletes from table
- `clearDismissedAlerts(petId)` -- clears all for a pet (called when breed/type changes)

---

## Analysis Engine (`src/utils/healthAnalyzer.ts`)

### Interface

```typescript
interface HealthInsight {
  key: string;           // unique, e.g. "vaccine_overdue_rabies"
  type: 'vaccine_overdue' | 'vaccine_missing' | 'screening_due' | 'age_milestone' | 'breed_watch';
  priority: 'urgent' | 'high' | 'medium' | 'low';
  title: string;
  description: string;
  actionType: 'add_vaccine' | 'schedule_vet' | 'add_record' | 'info_only';
  actionLabel: string;
  actionParams?: { petId: number; prefillName?: string };
}
```

### Input

```typescript
function analyzeHealth(
  pet: Pet,
  vaccines: Vaccine[],
  allergies: Allergy[],
  medications: Medication[],
  dismissedKeys: string[]
): HealthInsight[]
```

Pure function. No database calls. Fully testable.

### Analysis Steps (priority order)

1. **Record completeness check** -- If zero vaccine records exist, return a single friendly prompt: "Add your vaccination records to get personalized health insights." Don't flood with 6 "missing vaccine" alerts.

2. **Vaccine overdue** (urgent if >2 months past due, high if within 2 months) -- For each vaccine the pet HAS on record, check date_administered + recommended interval against today.

3. **Core vaccines missing** (high) -- For the pet's species, check which core/required vaccines have never been recorded.

4. **Puppy/kitten series** (high) -- If pet is under 1 year, check vaccination series milestones based on age in weeks.

5. **Breed-specific screenings** (medium) -- Cross-reference breed from `breedHealthRisks.ts` with pet's current age. Trigger when pet reaches the recommended screening age.

6. **Age milestones** (medium) -- Senior wellness, dental, bloodwork based on species + age thresholds.

7. **Breed risk awareness** (low) -- General breed predisposition info. Only included if no higher-priority alert already covers that condition.

### Sorting

Urgent > high > medium > low. Within same priority: vaccine issues before screenings before informational.

### Filtering

Insights with keys present in `dismissedKeys` are excluded from the returned array.

---

## UI Integration

### 1. Pet List (Home Screen)

**Top banner:** Shows the single most urgent insight across ALL pets. Color-coded background (red=urgent, orange=high, yellow=medium). Tapping navigates to that pet's detail page. Hidden if no insights exist.

**Pet card badges:** Red circle with count in top-right corner of each PetCard. No badge if pet has zero insights.

### 2. Pet Detail Page

**Health Insights section:** Placed between the pet header and the medical records sections. Each insight is a card with:
- Color-coded left border (red/orange/yellow/green by priority)
- Icon matching the type
- Title and description text
- Primary action button (e.g., "Add Rabies Vaccine")
- Dismiss button ("Dismiss" or "Discussed with Vet")

If no insights exist, show a green checkmark state: "All caught up! No recommendations right now."

### 3. Action Routing

| actionType | Behavior |
|-----------|----------|
| `add_vaccine` | Navigate to `/record/vaccine?petId=X&prefillName=Y` |
| `add_record` | Navigate to relevant record form with prefill |
| `schedule_vet` | Dismiss the alert (acknowledgment) |
| `info_only` | Dismiss the alert (acknowledgment) |

### 4. Pre-fill Support

Vaccine, allergy, and medication forms accept optional `prefillName` query param to pre-populate the name field when navigating from an insight action.

---

## When Analysis Runs

- On app open (pet list `useFocusEffect`)
- After adding/editing a pet (pet detail `useFocusEffect`)
- After adding any medical record (pet detail reloads)

No background processing. Pure function runs in milliseconds on local data.

---

## Edge Cases

- **New pet with no records:** Single friendly prompt instead of multiple missing-vaccine alerts
- **Unknown breed (free text doesn't match data):** Skip breed-specific insights, still show species-level vaccine and age recommendations
- **Pet with no date of birth:** Skip age-dependent insights (puppy series, senior milestones, age-triggered screenings). Show only record-based insights.
- **Breed/type change on edit:** Clear dismissed alerts for that pet so new breed recommendations surface fresh
- **Same vaccine recorded multiple times:** Use the most recent date for interval calculations

---

## Files to Create/Modify

**Create:**
- `src/data/vaccineSchedules.ts` -- vaccine schedules + age milestones
- `src/utils/healthAnalyzer.ts` -- pure analysis function
- `src/db/alerts.ts` -- dismissed alerts CRUD
- `src/components/HealthInsightCard.tsx` -- individual insight card
- `src/components/HealthBanner.tsx` -- home screen top banner
- `__tests__/utils/healthAnalyzer.test.ts` -- analysis engine tests

**Modify:**
- `src/db/database.ts` -- add dismissed_alerts table migration
- `src/types.ts` -- add HealthInsight interface
- `app/(tabs)/index.tsx` -- add banner + badge counts
- `src/components/PetCard.tsx` -- add badge
- `app/pet/[id].tsx` -- add Health Insights section
- `app/record/vaccine.tsx` -- accept prefillName param
- `app/record/allergy.tsx` -- accept prefillName param
- `app/record/medication.tsx` -- accept prefillName param
- `src/db/pets.ts` -- clear dismissed alerts on breed/type change in updatePet
