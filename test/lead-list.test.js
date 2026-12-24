import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startTestServer, addUser } from './helpers.js';

test('lead list uses the same few queries however many leads there are', async (ctx) => {
  const t = await startTestServer();
  ctx.after(t.close);
  addUser(t.db, { id: 1, role: 'admin', team: 'sales' });
  const insert = t.db.prepare("INSERT INTO leads (id, name, email, message, owner_id) VALUES (?, 'A', 'a@mail.example', 'Hi', 1)");
  for (let id = 1; id <= 20; id++) insert.run(id);
  t.db.exec("INSERT INTO notes (lead_id, author_id, body) VALUES (1, 1, 'x'), (1, 1, 'y')");

  let queries = 0;
  const prepare = t.db.prepare.bind(t.db);
  t.db.prepare = (sql) => {
    queries += 1;
    return prepare(sql);
  };

  const { body } = await t.request('/api/leads', { userId: 1 });

  const first = body.find((lead) => lead.id === 1);
  assert.equal(body.length, 20);
  assert.equal(first.owner_name, 'User 1');
  assert.equal(first.notes_count, 2);
  assert.ok(queries <= 2, `ran ${queries} queries`);
});
