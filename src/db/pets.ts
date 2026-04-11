import { getDatabase } from './database';
import type { Pet, AnimalType } from '../types';

export async function createPet(
  userId: number,
  name: string,
  animalType: AnimalType,
  breed: string,
  dateOfBirth: string | null,
  photoUri: string | null
): Promise<Pet> {
  const db = await getDatabase();
  const result = await db.runAsync(
    'INSERT INTO pets (user_id, name, animal_type, breed, date_of_birth, photo_uri) VALUES (?, ?, ?, ?, ?, ?)',
    [userId, name.trim(), animalType, breed.trim(), dateOfBirth, photoUri]
  );

  const pet = await db.getFirstAsync<Pet>(
    'SELECT * FROM pets WHERE id = ?',
    [result.lastInsertRowId]
  );

  if (!pet) throw new Error('Failed to create pet');
  return pet;
}

export async function getPetsByUser(userId: number): Promise<Pet[]> {
  const db = await getDatabase();
  return db.getAllAsync<Pet>(
    'SELECT * FROM pets WHERE user_id = ? ORDER BY name ASC',
    [userId]
  );
}

export async function getPetById(petId: number): Promise<Pet | null> {
  const db = await getDatabase();
  return db.getFirstAsync<Pet>('SELECT * FROM pets WHERE id = ?', [petId]);
}

export async function updatePet(
  petId: number,
  name: string,
  animalType: AnimalType,
  breed: string,
  dateOfBirth: string | null,
  photoUri: string | null
): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `UPDATE pets SET name = ?, animal_type = ?, breed = ?, date_of_birth = ?, photo_uri = ?,
     updated_at = datetime('now') WHERE id = ?`,
    [name.trim(), animalType, breed.trim(), dateOfBirth, photoUri, petId]
  );
}

export async function deletePet(petId: number): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM pets WHERE id = ?', [petId]);
}
