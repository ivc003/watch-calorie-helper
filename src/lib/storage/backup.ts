import { migrate } from './migrations';
import { SCHEMA_VERSION, type PersistedData } from './schema';

export const BACKUP_APP = 'watch-calorie-helper';

export interface BackupFile {
  app: typeof BACKUP_APP;
  version: number;
  exportedAt: string;
  data: PersistedData;
}

export function makeBackup(data: PersistedData, now = new Date()): BackupFile {
  return { app: BACKUP_APP, version: SCHEMA_VERSION, exportedAt: now.toISOString(), data };
}

export const backupFilename = (today: string) => `watch-backup-${today}.json`;

export type ImportResult = { ok: true; data: PersistedData } | { ok: false; error: string };

/** Parse and validate a backup file. Older versions are migrated; anything else is rejected. */
export function parseBackup(text: string, today: string): ImportResult {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, error: 'That file is not valid JSON.' };
  }
  if (typeof raw !== 'object' || raw === null || (raw as { app?: unknown }).app !== BACKUP_APP) {
    return { ok: false, error: 'That file is not a WATCH backup.' };
  }
  const b = raw as { version?: unknown; data?: unknown };
  const version = typeof b.version === 'number' ? b.version : 0;
  if (version > SCHEMA_VERSION) {
    return { ok: false, error: 'This backup comes from a newer version of WATCH.' };
  }
  if (typeof b.data !== 'object' || b.data === null) {
    return { ok: false, error: 'The backup has no data in it.' };
  }
  return { ok: true, data: migrate(b.data, version, today) };
}

/** Trigger a browser download of the backup. */
export function downloadBackup(backup: BackupFile, filename: string) {
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
