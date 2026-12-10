# KAISALORA Read-Only Global Marketplace Schema & Security Audit

Audit date: 2026-12-10  
Target: hosted Supabase project currently connected to KAISALORA  
Scope: read-only metadata, RLS policies, grants, function definitions, migrations and Supabase security advisors. No database writes or configuration changes were made.

## Executive summary

The existing database has a meaningful marketplace foundation, but it is not yet a complete worldwide multi-vendor marketplace. Existing creator, earnings, payout, moderation and messaging tables should be extended carefully rather than recreated.

No production migration, payment activation, payout, account change or data modification was performed during this audit.

## Existing foundation observed

- Core tables exist for profiles, categories, products, product_files, orders and order_items.
- Creator-related tables exist: creators, creator_earnings and creator_payouts.
- Trust/moderation tables exist: product_reports and product_report_reviews.
- Buyer/creator communication tables exist: conversations, messages, message_blocks and message_reports.
- Payment-related tables exist: manual_payment_submissions and payment_webhook_events.
- All inspected public tables have RLS enabled.
- Product currency is stored on products; creator country is stored on creators.
- Product seller_id is nullable and references profiles. There is not yet an explicit product owner/source discriminator or product-origin-country field.
- Creator application_status currently permits not_applied, pending, approved and rejected. The desired lifecycle also needs under_review and suspended, with careful migration and transition rules.
- The creators.country field exists, but a country field alone does not establish that payouts, seller onboarding or legal eligibility are supported in that country.
- Product cards and detail pages still need creator attribution and safe public creator profile data, as noted in the separate foundation plan.

## Important gaps for worldwide readiness

1. **Explicit ownership:** Distinguish platform-owned products from creator-owned products without relying only on nullable seller_id. Define safe backfill rules for existing products before adding constraints.
2. **Creator lifecycle:** Expand application workflow to draft/submitted/under_review/approved/rejected/suspended, preserving existing approved creators and audit history.
3. **Country metadata:** Separate creator country from product origin and supported seller-country eligibility. Do not publish private identity or business data.
4. **Currency:** Preserve the original product amount and currency. Add a separate dated FX display layer only after choosing a reliable rate source; never overwrite source price with a converted display value.
5. **Moderation and rights:** Add creator rights confirmation/version history and moderation decisions/takedown records where current product_reports tables are insufficient.
6. **Ledger and payouts:** Existing creator_earnings and creator_payouts are only a starting point. A reconciled double-entry ledger, refund/chargeback reversals, settlement references and controlled payout workflow are still required before any creator money is represented as withdrawable.

## RLS and grants observations

- RLS is enabled on all inspected public tables.
- payment_webhook_events and platform_settings have no RLS policies. The inspected grants show no anon or authenticated table privileges; service_role has access. This appears consistent with server-only access, but should be kept under regression tests.
- creator_earnings and creator_payouts expose SELECT to authenticated users, with RLS policies restricting rows to the creator or an admin. Direct writes are not granted to authenticated users.
- manual_payment_submissions exposes SELECT to authenticated users with an own-or-admin RLS policy; direct INSERT/UPDATE/DELETE are not granted to authenticated users. Its SECURITY DEFINER submission RPCs are a separate access path and must be reviewed.
- Product policies permit public reads only for published products and restrict creator inserts to accounts passing app_is_creator(). Full storage bucket policy and signed-download end-to-end testing remain separate tasks.

## Function and payment-surface observations

- app_mark_order_paid_from_verified_gateway is executable only by service_role and checks the caller role, order status, amount and currency. This is an important control, but provider webhook signature verification and idempotency must also be tested in the eventual integration.
- app_create_pending_paid_order is callable by authenticated users and creates a pending order only; it does not itself capture payment.
- app_submit_manual_payment and app_submit_manual_bkash_payment are callable by authenticated users and create manual payment submissions for pending BDT orders. They do not themselves verify receipt of funds. These legacy/manual-payment RPCs must be explicitly included in the launch payment-disable/enable checklist; hiding a UI button alone is not a sufficient backend control.
- app_set_pending_payment_reference is callable by authenticated users for their own pending order. Its provider/reference semantics must be aligned with the final approved provider design.
- app_become_creator currently has no EXECUTE grant for authenticated users, which is consistent with public creator onboarding being closed.
- Admin SECURITY DEFINER RPCs check app_is_admin() inside the function body. The database advisor's authenticated-execution warnings therefore need function-by-function review, not blanket revocation that could break intended admin workflows.
- The inspected manual-payment SECURITY DEFINER functions use search_path=public, auth, unlike the hardened empty search_path used by many other functions. A review-only hardening proposal exists in the separate security PR; it must be tested against exact function definitions and grants before any production change.
- Explicit NULL validation is still worth adding to admin role/creator-review inputs; SQL three-valued logic means simple NOT IN checks do not reject NULL by themselves.

## Supabase security advisor snapshot

The advisor reported:
- Two RLS-enabled tables with no policies: payment_webhook_events and platform_settings. Grants inspection found no anon/authenticated table privileges for these; keep server-only access tested.
- 17 SECURITY DEFINER functions executable by authenticated users. Many are intentionally callable helpers/RPCs with internal checks, so each must be assessed by its body and ACL; do not bulk-revoke.
- Leaked-password protection is disabled in Auth. Review enabling it before launch, considering user sign-in impact and available project settings.

## Safe next implementation sequence

1. Review and document every product ownership case, including current null seller_id records.
2. Produce a migration proposal for explicit ownership, product origin, creator application lifecycle and audit records. Do not apply it to production.
3. Test that proposal against a disposable/local database with representative synthetic legacy products and creators.
4. Add tests for anon, authenticated customer, approved creator, pending creator, admin and service_role across tables, RPCs and storage.
5. Update Explore and product details to show safe creator/platform attribution and source currency.
6. Add creator application and moderation UI while keeping public onboarding gated until country and legal/payment eligibility are verified.
7. Design and test a ledger, refunds, chargebacks and payouts separately from product discovery.
8. Before launch, explicitly disable or enable each payment RPC and UI path according to written provider approval; test that no unapproved payment route can be invoked directly.

## Non-negotiable launch gates

- Written provider approval and production credentials for the actual marketplace flow.
- Eligible adult/legal business owner and verified country, banking, tax and identity requirements.
- Provider confirmation of merchant-of-record, split settlement, refunds, chargebacks and supported buyer/seller countries.
- Reviewed production migrations, RLS/storage/function tests and rollback plan.
- No public promise of universal country availability until each seller/payout route is confirmed.

## Limitations

This was a read-only snapshot of the connected hosted database and current application observations. It is not a formal penetration test, complete source-code review, legal opinion, provider approval or proof that every deployed frontend route behaves correctly. Storage bucket policies, Auth configuration details beyond the advisor finding, webhook implementation, live app E2E and provider credentials require separate verification.
