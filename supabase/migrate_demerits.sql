-- Add new columns to attendance
ALTER TABLE public.attendance ADD COLUMN IF NOT EXISTS demerits text[] DEFAULT '{}';
ALTER TABLE public.attendance ADD COLUMN IF NOT EXISTS excuse_status text DEFAULT 'Pending';

-- Drop the old demerits table as it is no longer used
DROP TABLE IF EXISTS public.demerits;
