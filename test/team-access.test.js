import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startTestServer, addUser } from './helpers.js';

test('a manager cannot reach another team lead', async (ctx) => {
  const t = await startTestServer();
  ctx.after(t.close);
  addUser(t.db, { id: 2, role: 'manager', team: 'sales' });
  addUser(t.db, { id: 3, role: 'manager', team: 'accounts' });
  t.db.exec("INSERT INTO leads (id, name, email, message, team) VALUES (1, 'A', 'a@mail.example', 'Hi', 'accounts')");
  const note = { method: 'POST', body: { text: 'x' } };

  assert.deepEqual((await t.request('/api/leads', { userId: 2 })).body, []);
  assert.equal((await t.request('/api/leads/1', { userId: 2 })).status, 404);
  assert.equal((await t.request('/api/leads/1/notes', { ...note, userId: 2 })).status, 404);

  // The team that owns the lead still has access.
  assert.equal((await t.request('/api/leads/1', { userId: 3 })).status, 200);
  assert.equal((await t.request('/api/leads/1/notes', { ...note, userId: 3 })).status, 201);
});
