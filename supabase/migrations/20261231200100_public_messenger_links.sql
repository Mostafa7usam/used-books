-- Buyers can message a Facebook seller without signing in. Only the Messenger
-- link is public; the group profile link and the rest stay out of the API.
revoke select on public.store_contacts from authenticated;
grant select (store_id, messenger_url) on public.store_contacts to anon, authenticated;
drop policy "owners and admins read contacts" on public.store_contacts;
create policy "messenger links are public" on public.store_contacts for select using (true);
