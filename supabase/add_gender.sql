-- Add gender column to cadets table
ALTER TABLE public.cadets ADD COLUMN IF NOT EXISTS gender text;

-- Update existing cadets to have 'Male' as default to avoid nulls breaking the UI
UPDATE public.cadets SET gender = 'Male' WHERE gender IS NULL;

-- Update existing 'MIDN CDT' ranks to 'Midshipman'
UPDATE public.cadets SET rank = 'Midshipman' WHERE rank = 'MIDN CDT';
