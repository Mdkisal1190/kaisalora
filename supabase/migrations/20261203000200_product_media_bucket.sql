-- Public product cover images are separate from private customer download files.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-media', 'product-media', true, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update
set public = true, file_size_limit = 5242880,
    allowed_mime_types = array['image/jpeg','image/png','image/webp'];

drop policy if exists "KAISALORA product media insert" on storage.objects;
create policy "KAISALORA product media insert"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'product-media'
  and (storage.foldername(name))[1] = auth.uid()::text
  and public.app_owns_product(((storage.foldername(name))[2])::uuid)
);

drop policy if exists "KAISALORA product media update" on storage.objects;
create policy "KAISALORA product media update"
on storage.objects for update to authenticated
using (
  bucket_id = 'product-media'
  and (storage.foldername(name))[1] = auth.uid()::text
  and public.app_owns_product(((storage.foldername(name))[2])::uuid)
)
with check (
  bucket_id = 'product-media'
  and (storage.foldername(name))[1] = auth.uid()::text
  and public.app_owns_product(((storage.foldername(name))[2])::uuid)
);

drop policy if exists "KAISALORA product media delete" on storage.objects;
create policy "KAISALORA product media delete"
on storage.objects for delete to authenticated
using (
  bucket_id = 'product-media'
  and (storage.foldername(name))[1] = auth.uid()::text
  and public.app_owns_product(((storage.foldername(name))[2])::uuid)
);
