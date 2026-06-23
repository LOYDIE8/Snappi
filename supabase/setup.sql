-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- Clean up existing tables (for development iteration)
drop table if exists public.demerits;
drop table if exists public.attendance;
drop table if exists public.cadets;
drop table if exists public.officers;

-- 1. Create Tables

-- Officers Table (linked to auth.users if possible, but here we just store the profile)
create table public.officers (
    id uuid primary key default uuid_generate_v4(),
    auth_user_id uuid references auth.users(id) on delete cascade,
    email text unique not null,
    rank text not null,
    first_name text not null,
    last_name text not null,
    dob date not null,
    barangay text not null,
    needs_password_reset boolean default true,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Cadets Table
create table public.cadets (
    id uuid primary key default uuid_generate_v4(),
    first_name text not null,
    last_name text not null,
    rank text not null,
    course text not null,
    section text not null,
    barangay text not null,
    email text,
    dob date not null,
    company text,
    platoon text,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Attendance Table
create table public.attendance (
    id uuid primary key default uuid_generate_v4(),
    cadet_id uuid references public.cadets(id) on delete cascade not null,
    semester text not null, -- 'MS1' or 'MS2'
    platoon text not null,
    formation_number integer not null, -- 1 to 15
    status text not null, -- 'Present', 'Absent', 'Excused'
    recorded_by uuid references public.officers(id),
    created_at timestamp with time zone default timezone('utc'::text, now()) not null,
    unique(cadet_id, semester, formation_number) -- A cadet has only one status per formation per semester
);

-- Demerits Table
create table public.demerits (
    id uuid primary key default uuid_generate_v4(),
    cadet_id uuid references public.cadets(id) on delete cascade not null,
    reason text not null,
    date date not null,
    recorded_by uuid references public.officers(id),
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 2. Setup Row Level Security (RLS)
-- For this initial version, we will allow authenticated users to read and write everything,
-- since the app is restricted to whitelisted officers only.

alter table public.officers enable row level security;
alter table public.cadets enable row level security;
alter table public.attendance enable row level security;
alter table public.demerits enable row level security;

create policy "Allow authenticated read officers" on public.officers for select to authenticated using (true);
create policy "Allow authenticated update officers" on public.officers for update to authenticated using (true);

create policy "Allow authenticated all cadets" on public.cadets for all to authenticated using (true);
create policy "Allow authenticated all attendance" on public.attendance for all to authenticated using (true);
create policy "Allow authenticated all demerits" on public.demerits for all to authenticated using (true);

-- 3. Seed Whitelisted Officers
-- Note: This only seeds the `public.officers` table. 
-- Since we cannot easily insert into `auth.users` with encrypted passwords directly via plain SQL (without using Supabase's crypto functions for password hashing),
-- we will use a different approach: The frontend will attempt to `signUp` the user.
-- Wait! If we allow `signUp`, anyone can sign up. We need to prevent public sign up.
-- If public sign-up is disabled in Supabase, the best way to seed users is using the Supabase Dashboard, or Admin API.
-- Because the user requested a specific password "Snappi2026!" for everyone, doing this entirely via SQL requires generating bcrypt hashes.
-- Fortunately, Supabase uses a specific extension (`pgcrypto`) and we CAN insert into `auth.users` via SQL.

-- Let's define a function to insert a user into auth.users and officers table.
CREATE OR REPLACE FUNCTION seed_officer(
    p_email text,
    p_rank text,
    p_first_name text,
    p_last_name text,
    p_dob date,
    p_barangay text
) RETURNS void AS $$
DECLARE
    v_user_id uuid;
    v_encrypted_password text;
BEGIN
    -- Only insert if the user does not exist in auth.users
    IF NOT EXISTS (SELECT 1 FROM auth.users WHERE email = p_email) THEN
        v_user_id := gen_random_uuid();
        -- 'Snappi2026!' bcrypt hash generated using a standard 10 rounds bcrypt
        v_encrypted_password := crypt('Snappi2026!', gen_salt('bf'));

        INSERT INTO auth.users (
            id, instance_id, email, encrypted_password, email_confirmed_at, 
            created_at, updated_at, raw_app_meta_data, raw_user_meta_data, 
            is_super_admin, role
        ) VALUES (
            v_user_id, '00000000-0000-0000-0000-000000000000', p_email, v_encrypted_password, now(),
            now(), now(), '{"provider":"email","providers":["email"]}', '{}',
            false, 'authenticated'
        );

        INSERT INTO auth.identities (
            id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at
        ) VALUES (
            gen_random_uuid(), v_user_id, format('{"sub":"%s","email":"%s"}', v_user_id::text, p_email)::jsonb, 'email', now(), now(), now()
        );

        INSERT INTO public.officers (
            auth_user_id, email, rank, first_name, last_name, dob, barangay
        ) VALUES (
            v_user_id, p_email, p_rank, p_first_name, p_last_name, p_dob, p_barangay
        );
    END IF;
END;
$$ LANGUAGE plpgsql;

-- Execute the seeding function for each whitelisted officer
SELECT seed_officer('jessalynancajas8@gmail.com', 'LT', 'Jessa-Lyn', 'Ancajas', '2000-01-01', 'Bakhawan');
SELECT seed_officer('cyralynrosacena@gmail.com', 'LT', 'Cyralyn', 'Rosaceña', '2000-01-01', 'Bitoon');
SELECT seed_officer('angelcaculba346@gmail.com', 'LT', 'Angel', 'Caculba', '2000-01-01', 'Agujo');
SELECT seed_officer('morenoyasmin178@gmail.com', 'LT', 'Yasmin', 'Moreno', '2000-01-01', 'Agujo');
SELECT seed_officer('denesserodrigo0@gmail.com', 'LT', 'Denesse', 'Rubio', '2000-01-01', 'Poblacion');
SELECT seed_officer('dacayanajanailustrisimo@gmail.com', 'LT', 'Jana', 'Dacayana', '2000-01-01', 'Bitoon');
SELECT seed_officer('jheliandoble@gmail.com', 'LT', 'Jhelian-Bryle', 'Doble', '2000-01-01', 'Tominjao');
SELECT seed_officer('victorianodinmark824@gmail.com', 'LT', 'Dinmark', 'Victoriano', '2000-01-01', 'Agujo');
SELECT seed_officer('jamesmarkrebaca@gmail.com', 'LT', 'Jaimes-Mark', 'Rebaca', '2000-01-01', 'Canhabagat');
SELECT seed_officer('caneteclarkdaniel@gmail.com', 'LT', 'Clark-Daniel', 'Cañete', '2000-01-01', 'Panugnawan');
SELECT seed_officer('arranchadocarljoshua268@gmail.com', 'LT', 'Carl-Joshua', 'Arranchado', '2000-01-01', 'Tominjao');
SELECT seed_officer('nullamelvincanete@gmail.com', 'LT', 'Melvin', 'Cañete', '2000-01-01', 'Bitoon');
SELECT seed_officer('rollanjames94@gmail.com', 'LT', 'James-Louie', 'Rollan', '2000-01-01', 'Caputatan Norte');
SELECT seed_officer('nachemantos5@gmail.com', 'LT', 'Nache-Jr.', 'Mantos', '2000-01-01', 'Maya');
SELECT seed_officer('rosacenajebie@gmail.com', 'LT', 'Jebie', 'Rosaceña', '2000-01-01', 'Bitoon');
SELECT seed_officer('rosalesjacklorenz98@gmail.com', 'LT', 'Jack-Lorenz', 'Rosales', '2000-01-01', 'Antipolo');
SELECT seed_officer('jonathancapisnon@gmail.com', 'LT', 'Jonathan', 'Capisnon', '2000-01-01', 'Bagay');
SELECT seed_officer('edgarondangan434@gmail.com', 'LT', 'Edgar-Jr.', 'Ondangan', '2000-01-01', 'Poblacion');
SELECT seed_officer('marjohngarrido64@gmail.com', 'LCDR', 'Marjohn', 'Garrido', '2005-07-13', 'Gairan');
SELECT seed_officer('kurtrejay@gmail.com', 'LCDR', 'Kurt-Rejay', 'Martizo', '2006-09-24', 'Pajo');
SELECT seed_officer('capecenio3@gmail.com', 'LCDR', 'Lloyd', 'Capecenio', '2005-12-22', 'Bakhawan');
SELECT seed_officer('rheyjayrivera9@gmail.com', 'LCDR', 'Rhey-Jay', 'Rivera', '2005-11-22', 'Lanao');
SELECT seed_officer('arrabisshaira13@gmail.com', 'LCDR', 'Shaira', 'Arrabis', '2005-08-13', 'Tapilon');
SELECT seed_officer('khateashleyseguvia14@gmail.com', 'LCDR', 'Khate-Ashley', 'Seguvia', '2005-11-14', 'Bitoon');
SELECT seed_officer('marklaurenceamolo2004@gmail.com', 'LCDR', 'Mark-Laurence', 'Amolo', '2004-08-09', 'Badiang');
SELECT seed_officer('aninonjerilee06@gmail.com', 'LCDR', 'Jeri-Lee', 'Aniñon', '2006-09-30', 'Bitoon');
SELECT seed_officer('tambagodaisymae45@gmail.com', 'LCDR', 'Daisy-Mae', 'Tambago', '2005-06-02', 'Tapilon');
SELECT seed_officer('roniel.salvado1@gmail.com', 'LCDR', 'Roniel', 'Salvado', '2006-09-11', 'Carnaza');
SELECT seed_officer('kira2shaoie@gmail.com', 'LCDR', 'Princess-Shakira', 'Arriesgado', '2006-03-23', 'Tapilon');
SELECT seed_officer('dirkjahninesanchez@gmail.com', 'LCDR', 'Dirk-Jahnine', 'Sanchez', '2006-01-10', 'Antipolo');

-- Clean up function
DROP FUNCTION seed_officer;
