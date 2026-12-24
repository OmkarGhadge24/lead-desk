# Incidents

## 1. Notes empty after migration
How I found it: Opened a lead with notes and saw blank text. The API reads `content`, so I checked the migration that added it (with Claude's help).
What I saw: The list showed that the lead had notes, but on opening it the note text was blank. Only the author and date appeared.
Cause: Migration 003 copied rows only where `content IS NOT NULL`. The new column was NULL everywhere.
Fix: New migration 004 copies `body` into empty `content`. Left 003 unchanged because it already ran. Seed script now writes `content`.
Test: notes-migration.test.js builds an old database, then upgrades it.
Follow-up: Drop `body` only after checking production data.

## 2. Manager saw another team's leads
How I found it: Signed in as the sales manager, then read the permission rule and every route that loads a lead (with Claude's help).
What I saw: Ravi is a sales manager, but his list also showed accounts team leads. He could open them and read their details.
Cause: Managers got the admin rule. Lead detail and add-note had no permission check.
Fix: Managers are limited to their team. All three routes use the same rule. Returns 404 so it does not reveal that the lead exists.
Test: team-access.test.js covers list, detail and add-note.
