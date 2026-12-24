-- Keep every lead, but leave the id only on the first copy so the index can be built.
UPDATE leads SET submission_id = NULL
WHERE submission_id IS NOT NULL
  AND id NOT IN (SELECT MIN(id) FROM leads WHERE submission_id IS NOT NULL GROUP BY submission_id);

CREATE UNIQUE INDEX idx_leads_submission_id ON leads(submission_id);