-- Foto bersama web + Android (persetujuan Lei 30 Desember 2026, poin 4 sinkronisasi).
-- Satu foto avatar pengurus + satu foto kegiatan per masjid, menggantikan
-- localStorage per perangkat. Struktur tabel lama tidak diubah.
-- Jalur objek tetap: <mosque_id>/avatar.jpg dan <mosque_id>/kegiatan.jpg
-- Bucket privat: baca hanya anggota masjid itu (semua peran), tulis/hapus
-- hanya admin + bendahara. Bukan baca publik anonim.
begin;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('simas-photos', 'simas-photos', false, 2097152, array['image/jpeg'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists simas_photos_member_read on storage.objects;
create policy simas_photos_member_read on storage.objects
  for select to authenticated
  using (
    bucket_id = 'simas-photos'
    and name ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/(avatar|kegiatan)\.jpg$'
    and public.simas_has_role(
      (storage.foldername(name))[1]::uuid,
      array['admin','takmir','bendahara','editor','viewer']::public.simas_role[])
  );

drop policy if exists simas_photos_staff_insert on storage.objects;
create policy simas_photos_staff_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'simas-photos'
    and name ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/(avatar|kegiatan)\.jpg$'
    and public.simas_has_role(
      (storage.foldername(name))[1]::uuid,
      array['admin','bendahara']::public.simas_role[])
  );

drop policy if exists simas_photos_staff_update on storage.objects;
create policy simas_photos_staff_update on storage.objects
  for update to authenticated
  using (
    bucket_id = 'simas-photos'
    and name ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/(avatar|kegiatan)\.jpg$'
    and public.simas_has_role(
      (storage.foldername(name))[1]::uuid,
      array['admin','bendahara']::public.simas_role[])
  )
  with check (
    bucket_id = 'simas-photos'
    and name ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/(avatar|kegiatan)\.jpg$'
    and public.simas_has_role(
      (storage.foldername(name))[1]::uuid,
      array['admin','bendahara']::public.simas_role[])
  );

drop policy if exists simas_photos_staff_delete on storage.objects;
create policy simas_photos_staff_delete on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'simas-photos'
    and name ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/(avatar|kegiatan)\.jpg$'
    and public.simas_has_role(
      (storage.foldername(name))[1]::uuid,
      array['admin','bendahara']::public.simas_role[])
  );

commit;
