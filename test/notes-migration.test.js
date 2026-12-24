import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openDb, migrate } from '../server/db.js';
import { addUser, migrateUpTo } from './helpers.js';

test('notes written before the new column keep their text', () => {
  const db = openDb(':memory:');
  migrateUpTo(db, '002_notes.sql');
  addUser(db, { id: 1, role: 'admin', team: 'sales' });
  db.exec("INSERT INTO leads (id, name, email, message) VALUES (1, 'A', 'a@mail.example', 'Hi')");
  db.exec("INSERT INTO notes (lead_id, author_id, body) VALUES (1, 1, 'Called, no answer')");

  migrate(db);

  assert.equal(db.prepare('SELECT content FROM notes').get().content, 'Called, no answer');
});
