-- KAISALORA MANUAL MIGRATION PART 9 OF 10.
-- Run parts in order, one at a time. Stop if any part reports an error.


create policy kaisalora_creators_select on public.creators
  for select to anon, authenticated
  using (application_status = 'approved' or id = auth.uid() or public.app_is_admin());
create policy kaisalora_creators_update on public.creators
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- 8. Storage: use the already-existing private digital-products bucket.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('digital-products', 'digital-products', false, 52428800, array['application/pdf','application/zip','application/x-zip-compressed','text/csv','text/plain','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/vnd.openxmlformats-officedocument.presentationml.presentation','application/msword','application/vnd.ms-excel','application/vnd.ms-powerpoint','image/png','image/jpeg','image/webp','image/gif'])
on conflict (id) do update
set public = false,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-media', 'product-media', true, 5242880, array['image/png','image/jpeg','image/webp','image/gif'])
on conflict (id) do update
set public = true,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

create or replace function public.app_storage_product_id(p_name text)
returns uuid language plpgsql immutable set search_path = public, storage as $$
begin
  return (storage.foldername(p_name))[1]::uuid;
exception when others then
  return null;
end $$;
grant execute on function public.app_storage_product_id(text) to anon, authenticated;

drop policy if exists kaisalora_files_read on storage.objects;
create policy kaisalora_files_read on storage.objects for select to authenticated
  using (bucket_id = 'digital-products' and (
    public.app_is_admin()
    or public.app_owns_product(public.app_storage_product_id(name))
    or public.app_has_purchased(public.app_storage_product_id(name))
  ));
drop policy if exists kaisalora_files_insert on storage.objects;
create policy kaisalora_files_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'digital-products' and public.app_can_manage_product_files(public.app_storage_product_id(name)));
drop policy if exists kaisalora_files_delete on storage.objects;
create policy kaisalora_files_delete on storage.objects for delete to authenticated
  using (bucket_id = 'digital-products' and public.app_can_manage_product_files(public.app_storage_product_id(name)));