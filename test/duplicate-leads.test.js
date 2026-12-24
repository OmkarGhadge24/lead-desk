import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openDb, migrate } from '../server/db.js';
import { startTestServer, migrateUpTo } from './helpers.js';

test('sending the same enquiry twice makes one lead and one email', async (ctx) => {
  const t = await startTestServer();
  ctx.after(t.close);
  const body = { name: 'A', email: 'a@mail.example', message: 'Hi', submission_id: 'abc' };
  const send = () => t.request('/api/leads', { method: 'POST', body });

  const [first, second] = await Promise.all([send(), send()]);

  assert.equal(first.body.id, second.body.id);
  assert.equal(t.db.prepare('SELECT COUNT(*) AS n FROM leads').get().n, 1);
  assert.equal(t.db.prepare('SELECT COUNT(*) AS n FROM outbox').get().n, 1);
});

test('migration copes with duplicates that already exist', () => {
  const db = openDb(':memory:');
  migrateUpTo(db, '004_backfill_note_content.sql');
  const insert = db.prepare("INSERT INTO leads (name, email, message, submission_id) VALUES ('A', 'a@mail.example', 'Hi', 'abc')");
  insert.run();
  insert.run();

  migrate(db);

  const ids = db.prepare('SELECT submission_id FROM leads ORDER BY id').all().map((r) => r.submission_id);
  assert.deepEqual(ids, ['abc', null]);
});
