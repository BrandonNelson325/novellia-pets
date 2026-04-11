import { getDatabase } from './database';
import type { Vaccine, Allergy, Medication, Severity } from '../types';

// --- Vaccines ---

export async function createVaccine(
  petId: number,
  name: string,
  dateAdministered: string,
  notificationId?: string
): Promise<Vaccine> {
  const db = await getDatabase();
  const result = await db.runAsync(
    'INSERT INTO vaccines (pet_id, name, date_administered, notification_id) VALUES (?, ?, ?, ?)',
    [petId, name.trim(), dateAdministered, notificationId ?? null]
  );
  const vaccine = await db.getFirstAsync<Vaccine>(
    'SELECT * FROM vaccines WHERE id = ?',
    [result.lastInsertRowId]
  );
  if (!vaccine) throw new Error('Failed to create vaccine');
  return vaccine;
}

export async function getVaccinesByPet(petId: number): Promise<Vaccine[]> {
  const db = await getDatabase();
  return db.getAllAsync<Vaccine>(
    'SELECT * FROM vaccines WHERE pet_id = ? ORDER BY date_administered DESC',
    [petId]
  );
}

export async function updateVaccine(
  vaccineId: number,
  name: string,
  dateAdministered: string
): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    'UPDATE vaccines SET name = ?, date_administered = ? WHERE id = ?',
    [name.trim(), dateAdministered, vaccineId]
  );
}

export async function deleteVaccine(vaccineId: number): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM vaccines WHERE id = ?', [vaccineId]);
}

// --- Allergies ---

export async function createAllergy(
  petId: number,
  name: string,
  severity: Severity,
  reactions: string[]
): Promise<Allergy> {
  const db = await getDatabase();
  const result = await db.runAsync(
    'INSERT INTO allergies (pet_id, name, severity, reactions) VALUES (?, ?, ?, ?)',
    [petId, name.trim(), severity, JSON.stringify(reactions)]
  );
  const allergy = await db.getFirstAsync<Allergy>(
    'SELECT * FROM allergies WHERE id = ?',
    [result.lastInsertRowId]
  );
  if (!allergy) throw new Error('Failed to create allergy');
  return allergy;
}

export async function getAllergiesByPet(petId: number): Promise<Allergy[]> {
  const db = await getDatabase();
  return db.getAllAsync<Allergy>(
    'SELECT * FROM allergies WHERE pet_id = ? ORDER BY created_at DESC',
    [petId]
  );
}

export async function updateAllergy(
  allergyId: number,
  name: string,
  severity: Severity,
  reactions: string[]
): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    'UPDATE allergies SET name = ?, severity = ?, reactions = ? WHERE id = ?',
    [name.trim(), severity, JSON.stringify(reactions), allergyId]
  );
}

export async function deleteAllergy(allergyId: number): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM allergies WHERE id = ?', [allergyId]);
}

// --- Medications ---

export async function createMedication(
  petId: number,
  name: string,
  dosage: string,
  instructions: string
): Promise<Medication> {
  const db = await getDatabase();
  const result = await db.runAsync(
    'INSERT INTO medications (pet_id, name, dosage, instructions) VALUES (?, ?, ?, ?)',
    [petId, name.trim(), dosage.trim(), instructions.trim()]
  );
  const medication = await db.getFirstAsync<Medication>(
    'SELECT * FROM medications WHERE id = ?',
    [result.lastInsertRowId]
  );
  if (!medication) throw new Error('Failed to create medication');
  return medication;
}

export async function getMedicationsByPet(petId: number): Promise<Medication[]> {
  const db = await getDatabase();
  return db.getAllAsync<Medication>(
    'SELECT * FROM medications WHERE pet_id = ? ORDER BY created_at DESC',
    [petId]
  );
}

export async function updateMedication(
  medicationId: number,
  name: string,
  dosage: string,
  instructions: string
): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    'UPDATE medications SET name = ?, dosage = ?, instructions = ? WHERE id = ?',
    [name.trim(), dosage.trim(), instructions.trim(), medicationId]
  );
}

export async function deleteMedication(medicationId: number): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM medications WHERE id = ?', [medicationId]);
}
