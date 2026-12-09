-- KAISALORA private buyer-to-admin product reporting.
-- Reports are allegations, not public ratings or proof of wrongdoing.
create table if not exists public.product_reports (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete restrict,
  reporter_id uuid not null references auth.users(id) on delete cascade,
  reason text not null check (reason in ('misleading', 'copyright', 'unsafe', 'spam', 'other')),
  details text not null check (char_length(trim(details)) between 10 and 2000),
  status text not null default 'open' check (status in ('open', 'reviewing', 'resolved', 'dismissed')),
  created_at timestamptz not null default now()
);

create index if not exists product_reports_status_created_idx
  on public.product_reports(status, created_at);

create unique index if not exists product_reports_one_active_per_reporter_product_idx
  on public.product_reports(product_id, reporter_id)
  where status in ('open', 'reviewing');

alter table public.product_reports enable row level security;

revoke all on table public.product_reports from anon, authenticated;
grant select on table public.product_reports to authenticated;
revoke update on table public.product_reports from authenticated;
grant update (status) on table public.product_reports to authenticated;
revoke insert on table public.product_reports from authenticated;
grant insert (product_id, reporter_id, reason, details) on table public.product_reports to authenticated;

-- Reviewer notes are kept in a separate admin-only table so reporters cannot read them.
create table if not exists public.product_report_reviews (
  report_id uuid primary key references public.product_reports(id) on delete cascade,
  review_note text check (review_note is null or char_length(review_note) <= 1000),
  reviewer_id uuid not null references auth.users(id),
  reviewed_at timestamptz not null default now()
);
alter table public.product_report_reviews enable row level security;
revoke all on table public.product_report_reviews from anon, authenticated;
grant select on table public.product_report_reviews to authenticated;
revoke insert, update on table public.product_report_reviews from authenticated;
grant insert (report_id, review_note, reviewer_id, reviewed_at) on table public.product_report_reviews to authenticated;
grant update (review_note, reviewer_id, reviewed_at) on table public.product_report_reviews to authenticated;

create policy "product_report_reviews_admin_select"
  on public.product_report_reviews for select to authenticated
  using ((select public.app_is_admin()));
create policy "product_report_reviews_admin_insert"
  on public.product_report_reviews for insert to authenticated
  with check ((select public.app_is_admin()) and reviewer_id = (select auth.uid()));
create policy "product_report_reviews_admin_update"
  on public.product_report_reviews for update to authenticated
  using ((select public.app_is_admin()))
  with check ((select public.app_is_admin()) and reviewer_id = (select auth.uid()));

create policy "product_reports_select_own_or_admin"
  on public.product_reports for select to authenticated
  using (reporter_id = (select auth.uid()) or (select public.app_is_admin()));

create policy "product_reports_insert_own_published_product"
  on public.product_reports for insert to authenticated
  with check (
    reporter_id = (select auth.uid())
    and status = 'open'
    and exists (
      select 1 from public.products p
      where p.id = product_id and p.status = 'published'
    )
  );

create policy "product_reports_update_admin_only"
  on public.product_reports for update to authenticated
  using ((select public.app_is_admin()))
  with check ((select public.app_is_admin()));
