-- KAISALORA MANUAL MIGRATION PART 6 OF 6.
-- Run parts in order, one at a time. Stop if any part reports an error.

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

drop policy if exists kaisalora_media_read on storage.objects;
create policy kaisalora_media_read on storage.objects for select
  using (bucket_id = 'product-media');
drop policy if exists kaisalora_media_insert on storage.objects;
create policy kaisalora_media_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'product-media' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists kaisalora_media_delete on storage.objects;
create policy kaisalora_media_delete on storage.objects for delete to authenticated
  using (bucket_id = 'product-media' and (storage.foldername(name))[1] = auth.uid()::text);

-- 9. Seed categories only when absent.
insert into public.categories (name, slug, sort_order)
select v.name, v.slug, v.ord
from (values
  ('Templates', 'templates', 1),
  ('Ebooks & Guides', 'ebooks-guides', 2),
  ('Graphics & Design', 'graphics-design', 3),
  ('AI Prompts', 'ai-prompts', 4),
  ('Courses', 'courses', 5),
  ('Software & Tools', 'software-tools', 6)
) as v(name, slug, ord)
where not exists (select 1 from public.categories c where c.slug = v.slug);

notify pgrst, 'reload schema';

-- After this migration has been reviewed and applied, assign the first
-- administrator manually from the SQL Editor using the correct account email.
