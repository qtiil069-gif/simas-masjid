-- Menu Ramadhan: jadwal & petugas, takjil, infaq, i'tikaf. Additive; existing data preserved.
-- Run after 20261106_distribution_profile.sql (delete policy pattern) on the same Supabase project.
begin;
create table if not exists public.ramadhan_records (
 id uuid primary key default gen_random_uuid(),
 mosque_id uuid not null references public.mosques(id) on delete cascade,
 year integer not null check(year between 2000 and 2200),
 record_type text not null check(record_type in ('jadwal','takjil','infaq','itikaf')),
 category text not null default '' check(char_length(category)<=100),
 occurred_on date not null default current_date,
 title text not null default '' check(char_length(title)<=250),
 person_name text not null default '' check(char_length(person_name)<=150),
 quantity integer not null default 0 check(quantity between 0 and 1000000),
 amount numeric(14,2) not null default 0 check(amount>=0),
 kind text check(kind in ('income','expense')),
 notes text not null default '' check(char_length(notes)<=1000),
 created_at timestamptz not null default now(),
 check((record_type='infaq' and kind is not null and amount>0) or (record_type<>'infaq' and kind is null))
);
alter table public.ramadhan_records enable row level security;
revoke all on public.ramadhan_records from public, anon, authenticated;
grant select, insert, delete on public.ramadhan_records to authenticated;
grant update(year,record_type,category,occurred_on,title,person_name,quantity,amount,kind,notes)
 on public.ramadhan_records to authenticated;
create index if not exists ramadhan_records_mosque_idx on public.ramadhan_records(mosque_id);
create index if not exists ramadhan_records_year_idx on public.ramadhan_records(mosque_id,year,record_type);
drop policy if exists module_staff_read on public.ramadhan_records;
create policy module_staff_read on public.ramadhan_records for select to authenticated
 using (public.simas_has_role(mosque_id,array['admin','bendahara','takmir']::public.simas_role[]));
drop policy if exists module_staff_insert on public.ramadhan_records;
create policy module_staff_insert on public.ramadhan_records for insert to authenticated
 with check (public.simas_has_role(mosque_id,array['admin','bendahara']::public.simas_role[]));
drop policy if exists module_staff_update on public.ramadhan_records;
create policy module_staff_update on public.ramadhan_records for update to authenticated
 using (public.simas_has_role(mosque_id,array['admin','bendahara']::public.simas_role[]))
 with check (public.simas_has_role(mosque_id,array['admin','bendahara']::public.simas_role[]));
drop policy if exists staff_delete on public.ramadhan_records;
create policy staff_delete on public.ramadhan_records for delete to authenticated
 using (public.simas_has_role(mosque_id,array['admin','bendahara']::public.simas_role[]));
drop trigger if exists log_module_change on public.ramadhan_records;
create trigger log_module_change after insert or update on public.ramadhan_records
 for each row execute function public.simas_module_log();
notify pgrst,'reload schema';
commit;
