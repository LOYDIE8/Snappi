-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Alter cadets table to add auth_user_id
ALTER TABLE public.cadets
ADD COLUMN IF NOT EXISTS auth_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL;

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_cadets_auth_user_id ON public.cadets(auth_user_id);

-- 2. Update Row Level Security (RLS) Policies
-- First, drop the existing overly permissive authenticated-all policies
DROP POLICY IF EXISTS "Allow authenticated all cadets" ON public.cadets;
DROP POLICY IF EXISTS "Allow authenticated all attendance" ON public.attendance;

-- Drop new policies if they already exist from a previous run to make the script re-runnable
DROP POLICY IF EXISTS "Allow officers all on cadets" ON public.cadets;
DROP POLICY IF EXISTS "Allow cadets select own" ON public.cadets;
DROP POLICY IF EXISTS "Allow officers all on attendance" ON public.attendance;
DROP POLICY IF EXISTS "Allow cadets select own attendance" ON public.attendance;

-- Create specific policies for Officers (full access) and Cadets (read-only for their own data)

-- CADETS Table Policies
CREATE POLICY "Allow officers all on cadets" ON public.cadets
    FOR ALL TO authenticated
    USING (EXISTS (SELECT 1 FROM public.officers WHERE auth_user_id = auth.uid()));

CREATE POLICY "Allow cadets select own" ON public.cadets
    FOR SELECT TO authenticated
    USING (auth_user_id = auth.uid());

-- ATTENDANCE Table Policies
CREATE POLICY "Allow officers all on attendance" ON public.attendance
    FOR ALL TO authenticated
    USING (EXISTS (SELECT 1 FROM public.officers WHERE auth_user_id = auth.uid()));

CREATE POLICY "Allow cadets select own attendance" ON public.attendance
    FOR SELECT TO authenticated
    USING (EXISTS (
        SELECT 1 FROM public.cadets 
        WHERE auth_user_id = auth.uid() AND public.attendance.cadet_id = public.cadets.id
    ));

-- (Note: public.demerits table has been dropped in a previous migration; infractions are stored in public.attendance)


-- 3. Create the register_student secure function (SECURITY DEFINER)
-- This function runs with the database owner's privileges, bypassing RLS to insert into auth.users and auth.identities
CREATE OR REPLACE FUNCTION public.register_student(
    p_student_id TEXT,
    p_first_name TEXT,
    p_last_name TEXT,
    p_email TEXT,
    p_password TEXT
) RETURNS UUID AS $$
DECLARE
    v_cadet_id UUID;
    v_auth_user_id UUID;
    v_encrypted_password TEXT;
BEGIN
    -- 1. Find the cadet matching Student ID and Name (case-insensitive, trimmed)
    SELECT id, auth_user_id INTO v_cadet_id, v_auth_user_id
    FROM public.cadets
    WHERE student_id = p_student_id
      AND LOWER(TRIM(first_name)) = LOWER(TRIM(p_first_name))
      AND LOWER(TRIM(last_name)) = LOWER(TRIM(p_last_name))
    LIMIT 1;

    -- 2. If no cadet found, raise an exception
    IF v_cadet_id IS NULL THEN
        RAISE EXCEPTION 'Verification failed: Student ID and name do not match our records.';
    END IF;

    -- 3. If cadet already registered, raise an exception
    IF v_auth_user_id IS NOT NULL THEN
        RAISE EXCEPTION 'Verification failed: An account has already been registered for this Student ID.';
    END IF;

    -- 4. Check if the email is already in use in auth.users
    IF EXISTS (SELECT 1 FROM auth.users WHERE email = p_email) THEN
        RAISE EXCEPTION 'Verification failed: This email is already registered to another account.';
    END IF;

    -- 5. Create a new auth user
    v_auth_user_id := gen_random_uuid();
    v_encrypted_password := crypt(p_password, gen_salt('bf'));

    INSERT INTO auth.users (
        id, instance_id, email, encrypted_password, email_confirmed_at, 
        created_at, updated_at, raw_app_meta_data, raw_user_meta_data, 
        is_super_admin, role, aud, is_sso_user, is_anonymous,
        email_change, phone_change, recovery_token, confirmation_token, phone_change_token,
        email_change_token_new, reauthentication_token, email_change_token_current, email_change_confirm_status
    ) VALUES (
        v_auth_user_id, '00000000-0000-0000-0000-000000000000', p_email, v_encrypted_password, now(),
        now(), now(), '{"provider":"email","providers":["email"]}', '{"email_verified": true}',
        false, 'authenticated', 'authenticated', false, false,
        '', '', '', '', '',
        '', '', '', 0
    );

    INSERT INTO auth.identities (
        id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at
    ) VALUES (
        v_auth_user_id, v_auth_user_id, format('{"sub":"%s","email":"%s"}', v_auth_user_id::text, p_email)::jsonb, 'email', v_auth_user_id::text, now(), now(), now()
    );

    -- 6. Link the cadet record to the auth user and save their email
    UPDATE public.cadets
    SET auth_user_id = v_auth_user_id,
        email = p_email
    WHERE id = v_cadet_id;

    RETURN v_auth_user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Temporary diagnostic function to inspect working auth profiles
CREATE OR REPLACE FUNCTION public.inspect_auth_user(p_email TEXT)
RETURNS JSONB AS $$
DECLARE
    v_user JSONB;
BEGIN
    SELECT row_to_json(u)::jsonb INTO v_user
    FROM auth.users u
    WHERE email = p_email
    LIMIT 1;
    RETURN v_user;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
