-- DPOC Entrance Admission Portal: Supabase schema and access policies.
-- Run in Supabase SQL Editor. The owner email is explicitly fixed as requested.
-- Never expose the service-role key in website JavaScript.

create extension if not exists pgcrypto;

create table if not exists public.staff_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  role text not null check (role in ('owner','editor')),
  created_at timestamptz not null default now()
);

create table if not exists public.staff_allowlist (
  email text primary key,
  created_at timestamptz not null default now()
);

create table if not exists public.form_config (
  id integer primary key check (id = 1),
  config jsonb not null,
  updated_by uuid references auth.users(id),
  updated_at timestamptz not null default now()
);

create table if not exists public.applications (
  id uuid primary key default gen_random_uuid(),
  applicant_name text not null,
  discord_id text not null,
  age_confirmation text not null,
  experience text not null default '',
  answers jsonb not null default '{}'::jsonb,
  agreement boolean not null check (agreement = true),
  status text not null default 'Pending' check (status in ('Pending','Under Review','Accepted','Declined')),
  staff_notes text not null default '',
  reviewed_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

alter table public.staff_profiles enable row level security;
alter table public.staff_allowlist enable row level security;
alter table public.form_config enable row level security;
alter table public.applications enable row level security;

-- Determine access from the authenticated profile; no public profile visibility.
create or replace function public.current_staff_role()
returns text language sql stable security definer set search_path = public
as $$ select role from public.staff_profiles where user_id = auth.uid() $$;

-- Owner bootstrap: owner role can only be provisioned for the exact owner email.
-- Editors are provisioned only when their email was added by the owner.
create or replace function public.handle_auth_user()
returns trigger language plpgsql security definer set search_path = public
as $$
declare normalized_email text;
begin
  normalized_email := lower(coalesce(new.email,''));
  if normalized_email = 'notoriousuno0@gmail.com' then
    insert into public.staff_profiles(user_id,email,role)
    values(new.id,normalized_email,'owner')
    on conflict(user_id) do update set email=excluded.email, role='owner';
  elsif exists(select 1 from public.staff_allowlist where email=normalized_email) then
    insert into public.staff_profiles(user_id,email,role)
    values(new.id,normalized_email,'editor')
    on conflict(user_id) do update set email=excluded.email, role='editor';
  end if;
  return new;
end $$;

drop trigger if exists on_auth_user_created_dpoc on auth.users;
create trigger on_auth_user_created_dpoc
after insert or update of email on auth.users
for each row execute function public.handle_auth_user();

-- A staff profile row for the owner is created when the owner first signs in.
create policy "staff can view staff profiles" on public.staff_profiles
for select to authenticated using (public.current_staff_role() in ('owner','editor'));
-- No client-side direct insert/update/delete policies on staff_profiles or allowlist.
-- Owner functions below perform staff changes under definer authority.

create policy "public can read form configuration" on public.form_config
for select to anon, authenticated using (true);
create policy "staff can edit form configuration" on public.form_config
for all to authenticated using (public.current_staff_role() in ('owner','editor'))
with check (public.current_staff_role() in ('owner','editor'));

create policy "public can submit applications" on public.applications
for insert to anon, authenticated with check (
  agreement = true
  and length(trim(applicant_name)) between 1 and 100
  and length(trim(discord_id)) between 1 and 100
  and age_confirmation in ('I meet the community age requirement','I do not meet the community age requirement')
);
create policy "staff can read applications" on public.applications
for select to authenticated using (public.current_staff_role() in ('owner','editor'));
create policy "staff can update application reviews" on public.applications
for update to authenticated using (public.current_staff_role() in ('owner','editor'))
with check (public.current_staff_role() in ('owner','editor'));

create or replace function public.owner_add_staff(staff_email text)
returns void language plpgsql security definer set search_path = public
as $$
declare normalized_email text;
begin
  if public.current_staff_role() <> 'owner' then
    raise exception 'Owner privileges required';
  end if;
  normalized_email := lower(trim(staff_email));
  if normalized_email = '' or normalized_email = 'notoriousuno0@gmail.com' then
    raise exception 'Invalid staff email';
  end if;
  insert into public.staff_allowlist(email) values(normalized_email)
  on conflict(email) do nothing;
  -- If the email already has an Auth account, provision its editor profile.
  insert into public.staff_profiles(user_id,email,role)
  select id,lower(email),'editor' from auth.users where lower(email)=normalized_email
  on conflict(user_id) do update set email=excluded.email,role='editor';
end $$;

create or replace function public.owner_remove_staff(staff_email text)
returns void language plpgsql security definer set search_path = public
as $$
declare normalized_email text;
begin
  if public.current_staff_role() <> 'owner' then
    raise exception 'Owner privileges required';
  end if;
  normalized_email := lower(trim(staff_email));
  if normalized_email = 'notoriousuno0@gmail.com' then
    raise exception 'Cannot remove owner';
  end if;
  delete from public.staff_allowlist where email=normalized_email;
  delete from public.staff_profiles where email=normalized_email and role='editor';
end $$;

revoke all on function public.owner_add_staff(text) from public;
revoke all on function public.owner_remove_staff(text) from public;
grant execute on function public.owner_add_staff(text) to authenticated;
grant execute on function public.owner_remove_staff(text) to authenticated;

-- Seed the editable form configuration. The website also contains a client-side fallback.
insert into public.form_config(id,config)
values (1, jsonb_build_object(
  'title','DPOC | ENTRANCE ADMISSION',
  'description','Complete the admission form carefully. Authorized staff will review your submission.',
  'qualifications',jsonb_build_array(
    'Demonstrates mature, respectful, and professional conduct within the community.',
    'Maintains an active Discord account and participates appropriately in community activities.',
    'Can follow community SOPs, policies, and confidentiality expectations.',
    'Communicates clearly and respectfully in written form.',
    'Has no active community restriction that prevents admission.',
    'Can participate in required training or an admission interview.'
  ),
  'requirements',jsonb_build_array(
    'Provide your Discord username or user ID.',
    'Confirm that you meet the community age requirement; do not provide your date of birth.',
    'Previous roleplay or community experience is optional.',
    'Answer all required entrance examination questions.',
    'Agree to abide by community rules and the admission review process.'
  ),
  'questions', '[]'::jsonb
))
on conflict(id) do nothing;

-- Important note: SQL seeds questions as [] above intentionally; the app fallback
-- contains the complete sample question bank. After first staff sign-in, save
-- from the Form Editor to persist that bank in form_config.
