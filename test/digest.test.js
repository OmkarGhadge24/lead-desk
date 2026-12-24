import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openDb, migrate } from '../server/db.js';
import { runDigest } from '../server/lib/digest.js';

process.env.TZ = 'UTC';

test('summary covers the whole IST day on a UTC server', async () => {
  const db = openDb(':memory:');
  migrate(db);
  const insert = db.prepare("INSERT INTO leads (name, email, message, created_at) VALUES (?, 'a@mail.example', 'Hi', ?)");
  const at = (ist) => new Date(`${ist}+05:30`).toISOString();
  insert.run('day before', at('2026-03-08T23:59:00'));
  insert.run('just after midnight', at('2026-03-09T00:01:00'));
  insert.run('late evening', at('2026-03-09T23:59:00'));
  insert.run('next day', at('2026-03-10T00:01:00'));

  const result = await runDigest(db, { send: async () => {} }, new Date('2026-03-10T09:00:00+05:30'));

  assert.deepEqual(result.leads.map((l) => l.name), ['just after midnight', 'late evening']);
});
