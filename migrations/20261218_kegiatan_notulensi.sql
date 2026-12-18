-- Kegiatan jangka panjang/pendek (bulanan, mingguan) + Notulensi Rapat.
-- Additive; data lama dipertahankan.
begin;
alter table public.events
  add column if not exists horizon text not null default 'mingguan'
    check(horizon in ('jangka_panjang','bulanan','mingguan')),
  add column if not exists status text not null default 'rencana'
    check(status in ('rencana','berlangsung','selesai')),
  add column if not exists person_in_charge text not null default '' check(char_length(person_in_charge)<=150),
  add column if not exists location text not null default '' check(char_length(location)<=250),
  add column if not exists target text not null default '' check(char_length(target)<=500),
  add column if not exists repeat_pattern text not null default '' check(char_length(repeat_pattern)<=150);

create table if not exists public.meeting_minutes (
  id uuid primary key default gen_random_uuid(),
  mosque_id uuid not null references public.mosques(id) on delete cascade,
  meeting_date date not null default current_date,
  title text not null check(char_length(btrim(title)) between 3 and 200),
  leader text not null default '' check(char_length(leader)<=150),
  attendees text not null default '' check(char_length(attendees)<=2000),
  agenda text not null default '' check(char_length(agenda)<=5000),
  discussion text not null default '' check(char_length(discussion)<=10000),
  decisions text not null default '' check(char_length(decisions)<=10000),
  follow_up text not null default '' check(char_length(follow_up)<=5000),
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now()
);
alter table public.meeting_minutes enable row level security;
revoke all on public.meeting_minutes from public, anon, authenticated;
grant select, insert, delete on public.meeting_minutes to authenticated;
grant update(meeting_date,title,leader,attendees,agenda,discussion,decisions,follow_up)
  on public.meeting_minutes to authenticated;
create index if not exists meeting_minutes_mosque_idx
  on public.meeting_minutes(mosque_id, meeting_date desc);
drop policy if exists meeting_minutes_read on public.meeting_minutes;
create policy meeting_minutes_read on public.meeting_minutes for select to authenticated
  using (public.simas_has_role(mosque_id, array['admin','bendahara','takmir']::public.simas_role[]));
drop policy if exists meeting_minutes_insert on public.meeting_minutes;
create policy meeting_minutes_insert on public.meeting_minutes for insert to authenticated
  with check (public.simas_has_role(mosque_id, array['admin','bendahara','takmir']::public.simas_role[]));
drop policy if exists meeting_minutes_update on public.meeting_minutes;
create policy meeting_minutes_update on public.meeting_minutes for update to authenticated
  using (public.simas_has_role(mosque_id, array['admin','bendahara','takmir']::public.simas_role[]))
  with check (public.simas_has_role(mosque_id, array['admin','bendahara','takmir']::public.simas_role[]));
drop policy if exists meeting_minutes_delete on public.meeting_minutes;
create policy meeting_minutes_delete on public.meeting_minutes for delete to authenticated
  using (public.simas_has_role(mosque_id, array['admin','bendahara','takmir']::public.simas_role[]));
notify pgrst, 'reload schema';
commit;
