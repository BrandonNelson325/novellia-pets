import { getDatabase } from './database';
import type { Document } from '../types';

export async function createDocument(
  petId: number,
  name: string,
  fileUri: string,
  fileType: 'photo' | 'pdf'
): Promise<Document> {
  const db = await getDatabase();
  const result = await db.runAsync(
    'INSERT INTO documents (pet_id, name, file_uri, file_type) VALUES (?, ?, ?, ?)',
    [petId, name.trim(), fileUri, fileType]
  );
  const doc = await db.getFirstAsync<Document>(
    'SELECT * FROM documents WHERE id = ?',
    [result.lastInsertRowId]
  );
  if (!doc) throw new Error('Failed to create document');
  return doc;
}

export async function getDocumentsByPet(petId: number): Promise<Document[]> {
  const db = await getDatabase();
  return db.getAllAsync<Document>(
    'SELECT * FROM documents WHERE pet_id = ? ORDER BY created_at DESC',
    [petId]
  );
}

export async function deleteDocument(documentId: number): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM documents WHERE id = ?', [documentId]);
}
