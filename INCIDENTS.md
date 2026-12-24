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

## 3. Duplicate leads and emails
How I found it: Double-clicked Send on a slow connection, then traced the POST route (with Claude's help).
What I saw: After double-clicking Send on a slow connection, the same enquiry appeared twice in the list.
Cause: No uniqueness check on submission_id, button stayed active, email sent before saving.
Fix: Unique index, insert first, email only for a new row, button disabled while sending.
Test: duplicate-leads.test.js sends two requests at once and upgrades a database that has duplicates.
Trade-offs: If the email fails after saving, a retry will not resend it; a retry queue would fix that. Old duplicate leads are kept for the team to review.

## 4. Late-night leads missing from summary
How I found it: Compared how the start and end times were built, then ran digestWindow with TZ=UTC (with Claude's help).
What I saw: The summary window started at 00:00 UTC, which is 5:30 AM in India. Leads received between midnight and 5:30 AM fell outside it.
Cause: The start time had no offset. Lambda runs in UTC, so leads from 00:00 to 05:30 IST were skipped. The README note about IST was wrong.
Fix: Added +05:30 to the start time and corrected the README.
Test: digest.test.js sets TZ=UTC and checks leads on both sides of midnight.
Follow-up: Summaries already sent are still missing leads; tell the sales head.

## 5. Leads today drops to zero
How I found it: The README says Lambda runs several copies, so I looked for state kept in memory (with Claude's help). Restarted the server to reproduce.
What I saw: The counter went up after I sent an enquiry. After restarting the server it showed 0, although the lead was still in the list.
Cause: The count was a variable inside each copy. Its day change also followed the server's UTC clock.
Fix: Count today's (IST) leads from the database. This reads every row, which is fine at this size.
Test: stats.test.js uses two app instances on one database and checks the midnight boundary.

## 6. Slow lead list
How I found it: Read the list route and saw queries inside a loop. Counted them (with Claude's help).
What I saw: The list loaded quickly on my laptop, but the test showed 42 database queries for just 20 leads. The number grew with every lead added.
Cause: Two extra queries per lead, each a 10 ms round trip in production.
Fix: One query with two subqueries, plus an index on notes(lead_id). Response shape is unchanged.
Test: lead-list.test.js limits the number of queries and checks owner and note count.
Follow-up: Add pagination as the list grows.

## Other issues noticed (not fixed)
- POST /api/internal/digest has no authentication and returns names and emails. The scheduler should send a secret.
- The API trusts the x-user-id header, so anyone can act as any user. It needs real login.
- The enquiry form returns a 500 error if a field is not text.
- npm test did not run on Node 22 (fixed in fix/test-script).
