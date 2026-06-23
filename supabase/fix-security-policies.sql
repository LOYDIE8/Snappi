-- =====================================================================
-- SNAPP PRE-DEPLOYMENT SECURITY & ACCESS CONTROL UPDATE
-- This script secures the bulletin board, formation schedule, profile 
-- view, and bulletin storage bucket before deployment.
-- =====================================================================

-- 1. Enable RLS on bulletin_posts, bulletin_comments, and next_formation
ALTER TABLE public.bulletin_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bulletin_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.next_formation ENABLE ROW LEVEL SECURITY;

-- 2. Clean up any conflicting policies
DROP POLICY IF EXISTS "Allow authenticated read bulletin_posts" ON public.bulletin_posts;
DROP POLICY IF EXISTS "Allow officers insert bulletin_posts" ON public.bulletin_posts;
DROP POLICY IF EXISTS "Allow officers update bulletin_posts" ON public.bulletin_posts;
DROP POLICY IF EXISTS "Allow officers delete bulletin_posts" ON public.bulletin_posts;

DROP POLICY IF EXISTS "Allow authenticated read bulletin_comments" ON public.bulletin_comments;
DROP POLICY IF EXISTS "Allow authenticated insert bulletin_comments" ON public.bulletin_comments;
DROP POLICY IF EXISTS "Allow owner update bulletin_comments" ON public.bulletin_comments;
DROP POLICY IF EXISTS "Allow owner or officer delete bulletin_comments" ON public.bulletin_comments;

DROP POLICY IF EXISTS "Allow authenticated read next_formation" ON public.next_formation;
DROP POLICY IF EXISTS "Allow officers modify next_formation" ON public.next_formation;

-- 3. Define Policies for bulletin_posts
CREATE POLICY "Allow authenticated read bulletin_posts" ON public.bulletin_posts
    FOR SELECT TO authenticated USING (true);

CREATE POLICY "Allow officers insert bulletin_posts" ON public.bulletin_posts
    FOR INSERT TO authenticated
    WITH CHECK (
        EXISTS (SELECT 1 FROM public.officers WHERE auth_user_id = auth.uid())
        AND author_id = auth.uid()
    );

CREATE POLICY "Allow officers update bulletin_posts" ON public.bulletin_posts
    FOR UPDATE TO authenticated
    USING (
        EXISTS (SELECT 1 FROM public.officers WHERE auth_user_id = auth.uid())
        AND author_id = auth.uid()
    )
    WITH CHECK (
        EXISTS (SELECT 1 FROM public.officers WHERE auth_user_id = auth.uid())
        AND author_id = auth.uid()
    );

CREATE POLICY "Allow officers delete bulletin_posts" ON public.bulletin_posts
    FOR DELETE TO authenticated
    USING (EXISTS (SELECT 1 FROM public.officers WHERE auth_user_id = auth.uid()));

-- 4. Define Policies for bulletin_comments
CREATE POLICY "Allow authenticated read bulletin_comments" ON public.bulletin_comments
    FOR SELECT TO authenticated USING (true);

CREATE POLICY "Allow authenticated insert bulletin_comments" ON public.bulletin_comments
    FOR INSERT TO authenticated
    WITH CHECK (author_id = auth.uid());

CREATE POLICY "Allow owner update bulletin_comments" ON public.bulletin_comments
    FOR UPDATE TO authenticated
    USING (author_id = auth.uid())
    WITH CHECK (author_id = auth.uid());

CREATE POLICY "Allow owner or officer delete bulletin_comments" ON public.bulletin_comments
    FOR DELETE TO authenticated
    USING (
        author_id = auth.uid()
        OR EXISTS (SELECT 1 FROM public.officers WHERE auth_user_id = auth.uid())
    );

-- 5. Define Policies for next_formation
CREATE POLICY "Allow authenticated read next_formation" ON public.next_formation
    FOR SELECT TO authenticated USING (true);

CREATE POLICY "Allow officers modify next_formation" ON public.next_formation
    FOR ALL TO authenticated
    USING (EXISTS (SELECT 1 FROM public.officers WHERE auth_user_id = auth.uid()))
    WITH CHECK (EXISTS (SELECT 1 FROM public.officers WHERE auth_user_id = auth.uid()));

-- 6. Redefine user_profiles view with security_invoker = true
-- This propagates RLS restrictions from the underlying cadets/officers tables to the view.
CREATE OR REPLACE VIEW public.user_profiles WITH (security_invoker = true) AS
SELECT 
    auth_user_id AS id, 
    first_name, 
    last_name, 
    rank, 
    NULL AS avatar_url, 
    'officer' AS role 
FROM public.officers
WHERE auth_user_id IS NOT NULL
UNION ALL
SELECT 
    auth_user_id AS id, 
    first_name, 
    last_name, 
    rank, 
    avatar_url, 
    'cadet' AS role 
FROM public.cadets
WHERE auth_user_id IS NOT NULL;

-- 7. Register storage bucket for bulletin-images if it doesn't exist
INSERT INTO storage.buckets (id, name, public)
VALUES ('bulletin-images', 'bulletin-images', true)
ON CONFLICT (id) DO NOTHING;

-- 8. Storage RLS policies for bulletin-images
DROP POLICY IF EXISTS "Allow authenticated read from bulletin-images" ON storage.objects;
DROP POLICY IF EXISTS "Allow officers upload to bulletin-images" ON storage.objects;
DROP POLICY IF EXISTS "Allow officers delete from bulletin-images" ON storage.objects;

CREATE POLICY "Allow authenticated read from bulletin-images" ON storage.objects
    FOR SELECT TO authenticated
    USING (bucket_id = 'bulletin-images');

CREATE POLICY "Allow officers upload to bulletin-images" ON storage.objects
    FOR INSERT TO authenticated
    WITH CHECK (
        bucket_id = 'bulletin-images'
        AND EXISTS (SELECT 1 FROM public.officers WHERE auth_user_id = auth.uid())
    );

CREATE POLICY "Allow officers delete from bulletin-images" ON storage.objects
    FOR DELETE TO authenticated
    USING (
        bucket_id = 'bulletin-images'
        AND EXISTS (SELECT 1 FROM public.officers WHERE auth_user_id = auth.uid())
    );

-- 9. Guarantee proper RLS is active on cadets, officers, attendance
ALTER TABLE public.cadets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.officers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance ENABLE ROW LEVEL SECURITY;
