-- Kunci Takmir di notulensi jadi read-only (keputusan Lei, 30 Desember 2026).
-- SELECT tetap admin/bendahara/takmir; INSERT/UPDATE/DELETE hanya admin+bendahara.
begin;
drop policy if exists meeting_minutes_insert on public.meeting_minutes;
create policy meeting_minutes_insert on public.meeting_minutes for insert to authenticated
  with check (public.simas_has_role(mosque_id, array['admin','bendahara']::public.simas_role[]));
drop policy if exists meeting_minutes_update on public.meeting_minutes;
create policy meeting_minutes_update on public.meeting_minutes for update to authenticated
  using (public.simas_has_role(mosque_id, array['admin','bendahara']::public.simas_role[]))
  with check (public.simas_has_role(mosque_id, array['admin','bendahara']::public.simas_role[]));
drop policy if exists meeting_minutes_delete on public.meeting_minutes;
create policy meeting_minutes_delete on public.meeting_minutes for delete to authenticated
  using (public.simas_has_role(mosque_id, array['admin','bendahara']::public.simas_role[]));
notify pgrst, 'reload schema';
commit;
