create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  email text not null,
  message text not null,
  status text not null default 'unread' check (status in ('unread', 'read')),
  created_at timestamptz not null default now()
);

alter table public.contact_messages enable row level security;

create policy "Anyone can submit contact messages"
  on public.contact_messages
  for insert
  to anon, authenticated
  with check (
    length(trim(full_name)) between 1 and 120
    and length(trim(email)) between 3 and 320
    and length(trim(message)) between 1 and 5000
  );

create policy "Admins can read contact messages"
  on public.contact_messages
  for select
  to authenticated
  using (public.current_user_is_admin());

create policy "Admins can update contact messages"
  on public.contact_messages
  for update
  to authenticated
  using (public.current_user_is_admin())
  with check (public.current_user_is_admin());

create policy "Admins can delete contact messages"
  on public.contact_messages
  for delete
  to authenticated
  using (public.current_user_is_admin());

create index if not exists idx_contact_messages_created
  on public.contact_messages (created_at desc);

create index if not exists idx_contact_messages_status
  on public.contact_messages (status, created_at desc);
