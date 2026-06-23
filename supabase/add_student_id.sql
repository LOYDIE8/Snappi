-- Add student_id to cadets table
ALTER TABLE cadets 
ADD COLUMN student_id TEXT UNIQUE;

-- (Optional) If you want to ensure the column is searchable/indexed
CREATE INDEX IF NOT EXISTS idx_cadets_student_id ON cadets(student_id);
