import { getDatabase } from './database';
import { hashPassword, verifyPassword } from '../utils/auth';
import type { User } from '../types';

export async function createUser(
  email: string,
  password: string,
  securityQuestion: string,
  securityAnswer: string
): Promise<User> {
  const db = await getDatabase();
  const passwordHash = await hashPassword(password);
  const answerHash = await hashPassword(securityAnswer.toLowerCase().trim());

  const result = await db.runAsync(
    'INSERT INTO users (email, password_hash, security_question, security_answer_hash) VALUES (?, ?, ?, ?)',
    [email.toLowerCase().trim(), passwordHash, securityQuestion, answerHash]
  );

  const user = await db.getFirstAsync<User>(
    'SELECT * FROM users WHERE id = ?',
    [result.lastInsertRowId]
  );

  if (!user) throw new Error('Failed to create user');
  return user;
}

export async function loginUser(email: string, password: string): Promise<User | null> {
  const db = await getDatabase();
  const user = await db.getFirstAsync<User>(
    'SELECT * FROM users WHERE email = ?',
    [email.toLowerCase().trim()]
  );

  if (!user) return null;

  const valid = await verifyPassword(password, user.password_hash);
  return valid ? user : null;
}

export async function getUserByEmail(email: string): Promise<User | null> {
  const db = await getDatabase();
  return db.getFirstAsync<User>(
    'SELECT * FROM users WHERE email = ?',
    [email.toLowerCase().trim()]
  );
}

export async function resetPassword(
  email: string,
  securityAnswer: string,
  newPassword: string
): Promise<boolean> {
  const db = await getDatabase();
  const user = await getUserByEmail(email);
  if (!user) return false;

  const answerValid = await verifyPassword(
    securityAnswer.toLowerCase().trim(),
    user.security_answer_hash
  );
  if (!answerValid) return false;

  const newHash = await hashPassword(newPassword);
  await db.runAsync(
    'UPDATE users SET password_hash = ? WHERE id = ?',
    [newHash, user.id]
  );
  return true;
}

export async function updateUserProfile(
  userId: number,
  displayName: string,
  phone: string
): Promise<User | null> {
  const db = await getDatabase();
  await db.runAsync(
    'UPDATE users SET display_name = ?, phone = ? WHERE id = ?',
    [displayName.trim(), phone.trim(), userId]
  );
  return db.getFirstAsync<User>('SELECT * FROM users WHERE id = ?', [userId]);
}
