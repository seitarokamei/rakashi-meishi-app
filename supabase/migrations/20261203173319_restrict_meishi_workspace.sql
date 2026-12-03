-- Provision the two email addresses in meishi_private.members in the same
-- release transaction. Empty slots grant no access. No card data is rewritten.
create schema meishi_private;
revoke all on schema meishi_private from public, anon, authenticated;
create table meishi_private.members (
  slot smallint primary key check (slot in (1, 2)),
  email text not null unique check (email = lower(btrim(email)) and email ~ '^[^@[:space:]]+@[^@[:space:]]+$')
);
revoke all on table meishi_private.members from public, anon, authenticated;
alter table meishi_private.members enable row level security;

-- Look up the current, confirmed auth identity. An old JWT email, a user-
-- editable profile field, and an anonymous sign-in cannot grant membership.
create function meishi_private.is_member() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from auth.users u
    join meishi_private.members m on m.email = lower(u.email)
    where u.id = (select auth.uid()) and u.email_confirmed_at is not null
      and u.is_anonymous is not true and u.deleted_at is null
      and (u.banned_until is null or u.banned_until <= now())
  );
$$;
revoke all on function meishi_private.is_member() from public, anon, authenticated;
grant usage on schema meishi_private to authenticated;
grant execute on function meishi_private.is_member() to authenticated;

create function public.is_meishi_member() returns boolean
language sql stable security invoker set search_path = '' as $$
  select meishi_private.is_member();
$$;
revoke all on function public.is_meishi_member() from public, anon, authenticated;
grant execute on function public.is_meishi_member() to authenticated;

alter table public.business_cards enable row level security;
revoke all on table public.business_cards from public, anon, authenticated;
grant select, insert, update, delete on table public.business_cards to authenticated;
drop policy if exists "Allow all operations" on public.business_cards;
create policy meishi_members_manage on public.business_cards for all to authenticated
  using ((select meishi_private.is_member())) with check ((select meishi_private.is_member()));
-- Also enforce the boundary if this shared database has additional permissive policies.
create policy meishi_member_boundary on public.business_cards as restrictive for all to authenticated
  using ((select meishi_private.is_member())) with check ((select meishi_private.is_member()));

-- Restrict the original bucket in-place. Other buckets and their policies stay intact.
update storage.buckets set public = false where id = 'business-card-images';
create policy meishi_images_no_anon on storage.objects as restrictive for all to anon
  using (bucket_id <> 'business-card-images') with check (bucket_id <> 'business-card-images');
create policy meishi_images_member_boundary on storage.objects as restrictive for all to authenticated
  using (bucket_id <> 'business-card-images' or (select meishi_private.is_member()))
  with check (bucket_id <> 'business-card-images' or (select meishi_private.is_member()));
create policy meishi_images_manage on storage.objects for all to authenticated
  using (bucket_id = 'business-card-images' and (select meishi_private.is_member()))
  with check (bucket_id = 'business-card-images' and (select meishi_private.is_member()));

-- A plain substring search keeps punctuation and LIKE wildcards literal.
create function public.search_meishi_cards(search_term text)
returns setof public.business_cards language sql stable security invoker set search_path = '' as $$
  select c.* from public.business_cards c
  where strpos(lower(c.name), lower(search_term)) > 0
     or strpos(lower(c.company), lower(search_term)) > 0
     or strpos(lower(c.department), lower(search_term)) > 0
     or strpos(lower(c.title), lower(search_term)) > 0
     or strpos(lower(c.email), lower(search_term)) > 0
     or strpos(lower(c.phone), lower(search_term)) > 0
     or strpos(lower(c.address), lower(search_term)) > 0;
$$;
revoke all on function public.search_meishi_cards(text) from public, anon, authenticated;
grant execute on function public.search_meishi_cards(text) to authenticated;
