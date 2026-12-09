import { describe, expect, it } from 'vitest';
import { backupFilename, makeBackup, parseBackup } from './backup';
import { sampleData } from './sample';
import { SCHEMA_VERSION } from './schema';

const today = '2026-12-08';

describe('backup', () => {
  const data = sampleData(today);

  it('round-trips through JSON', () => {
    const text = JSON.stringify(makeBackup(data, new Date('2026-12-08T12:00:00Z')));
    const r = parseBackup(text, today);
    expect(r).toEqual({ ok: true, data });
  });

  it('stamps app, schema version and time', () => {
    const b = makeBackup(data, new Date('2026-12-08T12:00:00Z'));
    expect(b).toMatchObject({ app: 'watch-calorie-helper', version: SCHEMA_VERSION });
    expect(b.exportedAt).toBe('2026-12-08T12:00:00.000Z');
    expect(backupFilename(today)).toBe('watch-backup-2026-12-08.json');
  });

  it('rejects bad files with a friendly message', () => {
    expect(parseBackup('{nope', today)).toMatchObject({ ok: false, error: /not valid JSON/ });
    expect(parseBackup('{"app":"other"}', today)).toMatchObject({
      ok: false,
      error: /not a WATCH/,
    });
    expect(
      parseBackup(JSON.stringify({ app: 'watch-calorie-helper', version: 99, data: {} }), today),
    ).toMatchObject({ ok: false, error: /newer version/ });
    expect(
      parseBackup(JSON.stringify({ app: 'watch-calorie-helper', version: 1 }), today),
    ).toMatchObject({ ok: false, error: /no data/ });
  });

  it('migrates older backups', () => {
    const old = {
      app: 'watch-calorie-helper',
      version: 0,
      data: { onboarded: true, weightLog: [{ id: 'x', date: '2026-12-01', kg: 70 }] },
    };
    const r = parseBackup(JSON.stringify(old), today);
    expect(r.ok && r.data.weights).toEqual([{ id: 'x', date: '2026-12-01', kg: 70 }]);
  });
});
