import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startTestServer } from './helpers.js';

test('every copy of the API reports the same count', async (ctx) => {
  const a = await startTestServer();
  const b = await startTestServer({ db: a.db });
  ctx.after(a.close);
  ctx.after(b.close);
  await a.request('/api/leads', { method: 'POST', body: { name: 'A', email: 'a@mail.example', message: 'Hi' } });

  assert.equal((await b.request('/api/stats')).body.leadsToday, 1);
});

test('today starts at midnight IST', async (ctx) => {
  const t = await startTestServer({ clock: () => new Date('2026-03-10T10:00:00+05:30') });
  ctx.after(t.close);
  const insert = t.db.prepare("INSERT INTO leads (name, email, message, created_at) VALUES ('A', 'a@mail.example', 'Hi', ?)");
  insert.run(new Date('2026-03-09T23:30:00+05:30').toISOString());
  insert.run(new Date('2026-03-10T00:30:00+05:30').toISOString());

  assert.equal((await t.request('/api/stats')).body.leadsToday, 1);
});