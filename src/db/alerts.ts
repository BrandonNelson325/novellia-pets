import { getDatabase } from './database';

export async function getDismissedAlerts(petId: number): Promise<string[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<{ alert_key: string }>(
    'SELECT alert_key FROM dismissed_alerts WHERE pet_id = ?',
    [petId]
  );
  return rows.map((r) => r.alert_key);
}

export async function dismissAlert(petId: number, alertKey: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    'INSERT OR IGNORE INTO dismissed_alerts (pet_id, alert_key) VALUES (?, ?)',
    [petId, alertKey]
  );
}

export async function undismissAlert(petId: number, alertKey: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    'DELETE FROM dismissed_alerts WHERE pet_id = ? AND alert_key = ?',
    [petId, alertKey]
  );
}

export async function clearDismissedAlerts(petId: number): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM dismissed_alerts WHERE pet_id = ?', [petId]);
}
