-- KAISALORA SAFE SQL PART 13 OF 13.
-- Part 1 has already been applied. Run in order, one part at a time.
-- Stop if any part reports an error.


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
