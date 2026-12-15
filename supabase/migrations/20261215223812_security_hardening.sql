-- Address Supabase security advisor findings.
-- public_profiles bypassed RLS and is not used by the app; drop it.
drop view if exists public.public_profiles;

-- Trigger function: nobody needs to call it over the API.
revoke execute on function public.handle_new_user() from public, anon, authenticated;

-- is_admin() and owns_store() stay executable: RLS policies call them as the
-- querying role, and they only reveal facts about the caller themselves.
