-- 1. Alter public.attendance to support excuse reasons and attachments
ALTER TABLE public.attendance 
ADD COLUMN IF NOT EXISTS excuse_reason TEXT,
ADD COLUMN IF NOT EXISTS excuse_file_path TEXT;

-- 2. Alter public.cadets to support avatar images
ALTER TABLE public.cadets 
ADD COLUMN IF NOT EXISTS avatar_url TEXT;

-- 3. Register storage buckets if they do not exist
INSERT INTO storage.buckets (id, name, public)
VALUES 
  ('excuse-letters', 'excuse-letters', true),
  ('avatars', 'avatars', true)
ON CONFLICT (id) DO NOTHING;

-- 4. Set up Row Level Security (RLS) Policies on storage.objects
-- First, drop the existing policies to ensure re-runnability
DROP POLICY IF EXISTS "Allow authenticated uploads to excuse-letters" ON storage.objects;
DROP POLICY IF EXISTS "Allow public read from excuse-letters" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated uploads to avatars" ON storage.objects;
DROP POLICY IF EXISTS "Allow public read from avatars" ON storage.objects;
DROP POLICY IF EXISTS "Allow owners to delete avatars" ON storage.objects;

-- Policies for excuse-letters bucket
CREATE POLICY "Allow authenticated uploads to excuse-letters" ON storage.objects
    FOR INSERT TO authenticated
    WITH CHECK (bucket_id = 'excuse-letters');

CREATE POLICY "Allow public read from excuse-letters" ON storage.objects
    FOR SELECT TO authenticated
    USING (bucket_id = 'excuse-letters');

-- Policies for avatars bucket
CREATE POLICY "Allow authenticated uploads to avatars" ON storage.objects
    FOR INSERT TO authenticated
    WITH CHECK (bucket_id = 'avatars');

CREATE POLICY "Allow public read from avatars" ON storage.objects
    FOR SELECT TO public
    USING (bucket_id = 'avatars');

CREATE POLICY "Allow owners to delete avatars" ON storage.objects
    FOR DELETE TO authenticated
    USING (bucket_id = 'avatars' AND auth.uid() = owner);

-- 5. Add RLS policies for public.attendance to allow cadets to submit excuses
DROP POLICY IF EXISTS "Allow cadets insert own attendance" ON public.attendance;
DROP POLICY IF EXISTS "Allow cadets update own attendance" ON public.attendance;

CREATE POLICY "Allow cadets insert own attendance" ON public.attendance
    FOR INSERT TO authenticated
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.cadets 
            WHERE auth_user_id = auth.uid() AND public.attendance.cadet_id = public.cadets.id
        )
        AND status = 'Excused'
        AND excuse_status = 'Pending'
    );

CREATE POLICY "Allow cadets update own attendance" ON public.attendance
    FOR UPDATE TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.cadets 
            WHERE auth_user_id = auth.uid() AND public.attendance.cadet_id = public.cadets.id
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.cadets 
            WHERE auth_user_id = auth.uid() AND public.attendance.cadet_id = public.cadets.id
        )
        AND status = 'Excused'
        AND excuse_status = 'Pending'
    );

-- 6. Add RLS policies for public.cadets to allow cadets to update their own avatar and contact details
DROP POLICY IF EXISTS "Allow cadets update own" ON public.cadets;

CREATE POLICY "Allow cadets update own" ON public.cadets
    FOR UPDATE TO authenticated
    USING (auth_user_id = auth.uid())
    WITH CHECK (auth_user_id = auth.uid());

-- 7. Trigger to automatically delete the student's login account (auth.users) when their cadet record is deleted
CREATE OR REPLACE FUNCTION public.delete_auth_user_on_cadet_delete()
RETURNS TRIGGER AS $$
BEGIN
    IF OLD.auth_user_id IS NOT NULL THEN
        DELETE FROM auth.users WHERE id = OLD.auth_user_id;
    END IF;
    RETURN OLD;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS tr_delete_auth_user_on_cadet_delete ON public.cadets;

CREATE TRIGGER tr_delete_auth_user_on_cadet_delete
    AFTER DELETE ON public.cadets
    FOR EACH ROW
    EXECUTE FUNCTION public.delete_auth_user_on_cadet_delete();
