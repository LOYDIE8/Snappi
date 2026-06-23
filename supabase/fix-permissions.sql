-- Re-apply RLS and Policies to guarantee access
ALTER TABLE public.cadets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.officers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.demerits ENABLE ROW LEVEL SECURITY;

-- Drop existing to avoid conflicts
DROP POLICY IF EXISTS "Allow authenticated all cadets" ON public.cadets;
DROP POLICY IF EXISTS "Allow authenticated all attendance" ON public.attendance;
DROP POLICY IF EXISTS "Allow authenticated all demerits" ON public.demerits;
DROP POLICY IF EXISTS "Allow authenticated read officers" ON public.officers;
DROP POLICY IF EXISTS "Allow authenticated update officers" ON public.officers;

-- Recreate policies
CREATE POLICY "Allow authenticated all cadets" ON public.cadets FOR ALL TO authenticated USING (true);
CREATE POLICY "Allow authenticated all attendance" ON public.attendance FOR ALL TO authenticated USING (true);
CREATE POLICY "Allow authenticated all demerits" ON public.demerits FOR ALL TO authenticated USING (true);
CREATE POLICY "Allow authenticated read officers" ON public.officers FOR SELECT TO authenticated USING (true);
CREATE POLICY "Allow authenticated update officers" ON public.officers FOR UPDATE TO authenticated USING (true);

-- Ensure standard Supabase roles have table permissions
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA public TO anon, authenticated;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated;
GRANT ALL ON ALL ROUTINES IN SCHEMA public TO anon, authenticated;
