# KAISALORA implementation status and duplicate-work audit

Checked: 2026-12-09
Scope: GitHub `main`, draft PRs #8/#9/#10, connected Supabase project schema, applied migration ledger, public RLS policies, Storage policies, and relevant SQL migration files.

## Summary

Do not create a second creator system or a second payment system from scratch. Several implementations already exist in the repository as SQL migrations and UI code, but they are not present in the live database, and the checked-in migrations use a different/older schema. The current PR gates the incompatible creator UI and checkout paths rather than duplicating or activating them.

## Feature-by-feature status

| Area | Already present in repository? | Confirmed in live Supabase? | Current action |
|---|---|---|---|
| Creator application workflow | Partially. The marketplace SQL references `app_become_creator`, `app_admin_review_creator`, and a `creators` table; a later migration revokes public execution of the application RPC. | No `creators` table or those RPCs; live profile role check permits only `customer` and `admin`. | Keep Creator Workspace gated. Do not add a duplicate creator workflow. Reconcile the old migration and live schema before designing one additive migration. |
| Creator profile/earnings/payout UI | Yes, in the old `app/creator/workspace.js` and `profile-editor.js`. | No creator/earnings/payout tables. | UI is not activated by the PR; preserve it for later schema-aligned work. |
| Secure profile role changes | Existing live trigger `private.prevent_profile_role_escalation()` blocks authenticated users changing their own role. | Yes. The live role constraint still only allows customer/admin. | Keep the existing guard. Do not replace it with a weaker profile update policy. |
| Payment checkout and provider verification | Yes, partially: SSLCommerz create/IPN routes and SQL migrations for pending orders, webhook events, and verified-payment RPC. | No corresponding payment RPCs or webhook table were found; live orders use `user_id`, `total`, and `completed`, not `customer_id`, `total_amount`, and `paid`. | Keep checkout disabled. Adapt the existing design to live schema; do not create a duplicate payment implementation. |
| bKash/Nagad manual payment | Yes, in migrations for manual submissions and review RPCs. | No `manual_payment_submissions` table or review RPCs found. | Do not enable manual payments until a schema-aligned, merchant-authorized flow is reviewed. |
| Admin website settings | Yes, in migrations and UI; old design expects singleton row `id=1` with many columns. | Live `site_settings` is key/value: `setting_key`, `setting_value`, `updated_at`. | PR disables writes until the UI is mapped to the live key/value format. |
| Private digital product downloads | Yes, existing Storage policies and buyer UI. | Yes, live private bucket is `kaisalvora-products`; buyer access policy checks `orders.user_id` and `completed`. | PR aligns buyer download path with live schema/bucket. |
| Creator product uploads | Old UI exists and uses legacy bucket/table columns. | The live private buckets are `kaisalvora-products` and `kaisalvora-media`; Storage policies allow a signed-in user to upload only inside their own first-level folder. | Keep creator upload UI gated until product ownership and creator approval policies are aligned. |

## Applied-migration check

The live `supabase_migrations.schema_migrations` ledger contains only migrations dated 2026-12-05 and 2026-12-06 (profile-role protection, product owner/admin rules, completed-purchase download policy, site-settings API access, and policy cleanup). The checked-in marketplace, payment, manual-wallet, and admin-settings migration files listed below are not in that live ledger.

## Important existing migration files (do not blindly reapply)

- `20261201000000_kaisalora_marketplace.sql`: contains creator RPCs and legacy `seller_id` / `customer_id` / `total_amount` / `paid` assumptions. It references `public.creators` but does not create that table.
- `20261203000200_verified_payment_foundation.sql` and `20261203000300_secure_pending_payment_orders.sql`: existing payment foundation, but tied to the legacy order schema.
- `20261204000100_manual_bkash_payment_review.sql` and `20261204200000_add_nagad_manual_payment.sql`: existing manual-wallet implementation, also tied to legacy order fields/statuses.
- `20261204165607_admin_site_settings.sql` and `20261204190000_expand_admin_site_controls.sql`: old singleton settings schema, not the live key/value schema.
- `20261205000000_disable_public_creator_applications.sql`: revokes execution of the old creator application RPC.

## Safety observations

- Live profile role trigger prevents authenticated self-promotion. Preserve it.
- Live Storage bucket names are `kaisalvora-products` and `kaisalvora-media`; old frontend/migrations use other names.
- Live order status is `completed`; old payment/download code often expects `paid`.
- No production SQL, payment credentials, or deployment were changed during this audit.
- Do not apply the old migration set as-is. First produce one reconciled, additive migration plan with explicit rollback and policy review.
- User is a minor; any real merchant onboarding, business identity, settlement bank account, or creator payout arrangement requires an appropriately authorized adult/guardian and the provider's lawful requirements. Never misstate age or identity.

## Next safe implementation order

1. Finish read-only code/schema mapping and build validation for PR #10.
2. Reconcile the existing creator/payment migrations against the actual live schema; do not duplicate them.
3. Prepare a single additive creator application schema and server-side approval design only after RLS/role-trigger review.
4. Prepare a trusted pending-order and verified-payment flow mapped to live order columns/statuses.
5. Enable creator uploads, settings writes, or payments only after migration application and end-to-end tests are explicitly approved.
