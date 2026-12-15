-- CloudVault Academic Storage
-- Jalankan seluruh isi file ini satu kali di Supabase SQL Editor.

create table if not exists public.buckets (
  id text primary key,
  name text not null,
  description text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.folders (
  id uuid primary key default gen_random_uuid(),
  bucket_id text not null references public.buckets(id) on delete cascade,
  path text not null,
  created_at timestamptz not null default now(),
  constraint folders_bucket_path_unique unique (bucket_id, path)
);

create table if not exists public.files (
  id uuid primary key default gen_random_uuid(),
  bucket_id text not null references public.buckets(id) on delete cascade,
  folder_path text not null default '',
  file_name text not null,
  object_path text not null,
  file_size bigint not null default 0,
  mime_type text not null default 'application/octet-stream',
  uploaded_by uuid references auth.users(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  constraint files_object_path_unique unique (bucket_id, object_path)
);

create index if not exists folders_bucket_path_idx on public.folders (bucket_id, path);
create index if not exists files_bucket_folder_idx on public.files (bucket_id, folder_path);
create index if not exists files_file_name_idx on public.files (file_name);

alter table public.buckets enable row level security;
alter table public.folders enable row level security;
alter table public.files enable row level security;

grant usage on schema public to authenticated;
grant select, insert, update, delete on public.buckets to authenticated;
grant select, insert, update, delete on public.folders to authenticated;
grant select, insert, update, delete on public.files to authenticated;

-- Workspace bersama: semua pengguna yang berhasil login mempunyai hak kelola.
drop policy if exists "Authenticated users can manage buckets" on public.buckets;
create policy "Authenticated users can manage buckets"
  on public.buckets for all to authenticated
  using (true) with check (true);

drop policy if exists "Authenticated users can manage folders" on public.folders;
create policy "Authenticated users can manage folders"
  on public.folders for all to authenticated
  using (true) with check (true);

drop policy if exists "Authenticated users can manage file records" on public.files;
create policy "Authenticated users can manage file records"
  on public.files for all to authenticated
  using (true) with check (auth.uid() is not null);

-- Lima bucket sesuai kebutuhan proyek. Semua bucket dibuat PRIVATE.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('bucket-akademik', 'bucket-akademik', false, 15728640, array['application/pdf','application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','image/jpeg','image/png']),
  ('bucket-dosen', 'bucket-dosen', false, 15728640, array['application/pdf','application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','image/jpeg','image/png']),
  ('bucket-materi', 'bucket-materi', false, 15728640, array['application/pdf','application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','image/jpeg','image/png']),
  ('bucket-administrasi', 'bucket-administrasi', false, 15728640, array['application/pdf','application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','image/jpeg','image/png']),
  ('bucket-arsip', 'bucket-arsip', false, 15728640, array['application/pdf','application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','image/jpeg','image/png'])
on conflict (id) do nothing;

insert into public.buckets (id, name, description)
values
  ('bucket-akademik', 'bucket-akademik', 'Penyimpanan data dan dokumen mahasiswa.'),
  ('bucket-dosen', 'bucket-dosen', 'Penyimpanan data dosen dan dokumen pengajaran.'),
  ('bucket-materi', 'bucket-materi', 'Penyimpanan materi dan bahan perkuliahan.'),
  ('bucket-administrasi', 'bucket-administrasi', 'Penyimpanan dokumen administrasi kampus.'),
  ('bucket-arsip', 'bucket-arsip', 'Penyimpanan arsip akademik dan laporan.')
on conflict (id) do update set name = excluded.name, description = excluded.description;

insert into public.folders (bucket_id, path)
values
  ('bucket-akademik', 'Data_Mahasiswa'),
  ('bucket-akademik', 'Data_Nilai'),
  ('bucket-akademik', 'Kartu_Rencana_Studi'),
  ('bucket-akademik', 'Transkrip_Nilai'),
  ('bucket-dosen', 'Data_Dosen'),
  ('bucket-dosen', 'RPS'),
  ('bucket-dosen', 'Materi_Pengajaran'),
  ('bucket-materi', 'Materi_Kuliah'),
  ('bucket-materi', 'Presentasi'),
  ('bucket-materi', 'Modul'),
  ('bucket-administrasi', 'Surat_Menyurat'),
  ('bucket-administrasi', 'Formulir'),
  ('bucket-administrasi', 'Dokumen_Administrasi'),
  ('bucket-arsip', 'Arsip_Akademik'),
  ('bucket-arsip', 'Arsip_Tugas'),
  ('bucket-arsip', 'Arsip_Laporan')
on conflict (bucket_id, path) do nothing;

-- Kebijakan Storage: hanya pengguna yang sudah login yang dapat membaca,
-- mengunggah, memperbarui, atau menghapus objek dalam lima bucket CloudVault.
drop policy if exists "CloudVault authenticated read" on storage.objects;
create policy "CloudVault authenticated read"
  on storage.objects for select to authenticated
  using (bucket_id in ('bucket-akademik','bucket-dosen','bucket-materi','bucket-administrasi','bucket-arsip'));

drop policy if exists "CloudVault authenticated upload" on storage.objects;
create policy "CloudVault authenticated upload"
  on storage.objects for insert to authenticated
  with check (bucket_id in ('bucket-akademik','bucket-dosen','bucket-materi','bucket-administrasi','bucket-arsip'));

drop policy if exists "CloudVault authenticated update" on storage.objects;
create policy "CloudVault authenticated update"
  on storage.objects for update to authenticated
  using (bucket_id in ('bucket-akademik','bucket-dosen','bucket-materi','bucket-administrasi','bucket-arsip'))
  with check (bucket_id in ('bucket-akademik','bucket-dosen','bucket-materi','bucket-administrasi','bucket-arsip'));

drop policy if exists "CloudVault authenticated delete" on storage.objects;
create policy "CloudVault authenticated delete"
  on storage.objects for delete to authenticated
  using (bucket_id in ('bucket-akademik','bucket-dosen','bucket-materi','bucket-administrasi','bucket-arsip'));
