# Incidents

## 1. Notes empty after migration
How I found it: Opened a lead with notes and saw blank text. The API reads `content`, so I checked the migration that added it (with Claude's help).
What I saw: FILL IN
Cause: Migration 003 copied rows only where `content IS NOT NULL`. The new column was NULL everywhere.
Fix: New migration 004 copies `body` into empty `content`. Left 003 unchanged because it already ran. Seed script now writes `content`.
Test: notes-migration.test.js builds an old database, then upgrades it.
Follow-up: Drop `body` only after checking production data.
