# KAISALORA — SECURITY DEFINER Read-only Audit (2026-12-09)

## Scope and limits

This is a read-only catalog/function-definition review of the production Supabase project. No SQL writes, policy changes, function changes, test accounts, or payment actions were performed. This is not an authenticated penetration test and does not prove end-to-end safety.

Reviewed:
- All SECURITY DEFINER functions in the public schema: function names, arguments, owners, function settings, EXECUTE ACLs.
- Definitions for the core admin, creator, product-file, order, purchase, payment, earnings, and trigger functions.
- Existing prior read-only review of RLS/storage policies and selected function definitions.

## Inventory observations

- Public-schema SECURITY DEFINER functions have explicit ACLs in the catalog; no reviewed public function showed a default PUBLIC execute grant.
- Admin RPCs callable by `authenticated` include creator review, role assignment, admin stats, and manual-payment review. The reviewed definitions check `public.app_is_admin()`; manual-payment review also checks `auth.uid() is not null`.
- The gateway order-paid RPC is executable only by `service_role` (and postgres owner), and its body checks the caller role before updating a pending order.
- Trigger/internal functions such as earnings recording, creator/profile privilege guards, product guard, and new-user profile handler are not exposed as authenticated RPCs in their ACLs.
- User-scoped helper functions reviewed use `auth.uid()` to scope ownership/purchase checks.
- Reviewed application functions mostly use an empty search_path. Four manual-payment RPCs use `search_path=public, auth` despite schema-qualified table/function references; these are candidates for a carefully reviewed hardening change.

## Findings to resolve before enabling creator onboarding or payments

### 1. Review role-claim checks without a blind replacement

The definitions for `kaisalora_guard_creator_approval_fields`, `kaisalora_guard_profile_privileges`, `kaisalora_products_guard`, and `app_mark_order_paid_from_verified_gateway` use `auth.role()` to distinguish service-role calls. Supabase guidance specifically recommends replacing `auth.role()` checks in RLS policies with policy `TO` clauses; these four uses are inside function/trigger bodies, not policy expressions. Do not mechanically replace them. Confirm the current supported JWT role-claim pattern and test anonymous, authenticated, and service-role behavior in an isolated database before changing these functions.

### 2. Tighten manual-payment function search paths

These functions currently set `search_path=public, auth`:
- `app_admin_review_manual_bkash_payment`
- `app_admin_review_manual_payment`
- `app_submit_manual_bkash_payment`
- `app_submit_manual_payment`

Their inspected definitions schema-qualify application tables and Auth calls. A follow-up migration should set an empty search_path and fully qualify any remaining non-catalog references, then run function and manual-payment tests. Payment checkout remains disabled; this audit does not approve or activate manual payment.

### 3. Add explicit NULL validation to admin RPCs; decide self-review policy separately

- `app_admin_set_role` validates `p_role NOT IN (...)` but does not explicitly reject NULL. In SQL, a NULL comparison can evaluate to NULL rather than TRUE; downstream constraints may reject the write, but the function should reject NULL explicitly.
- `app_admin_review_creator` validates the status values but does not explicitly reject NULL. The draft hardening SQL adds explicit NULL checks for the user ID and decision.
- Whether an administrator may review their own creator application is a governance decision, not silently imposed by this patch. Define an independent-review rule before opening creator onboarding if self-approval is not acceptable.

These are hardening recommendations, not confirmed privilege-escalation exploits.

### 4. Earnings ledger needs refund/reversal design

The paid-order trigger records pending creator earnings once per order item and excludes orders marked with payment provider `free`. The inspected trigger does not itself implement refund/chargeback reversals. Before any payout feature is enabled, design an auditable reversal/hold workflow so a later refund or chargeback cannot leave an incorrect payable balance.

### 5. Payout execution is not ready

The schema contains creator payout records, but the reviewed public SECURITY DEFINER inventory did not expose a creator payout request/approval/settlement RPC. This is not proof no other application path exists; inspect all code and policies before implementing. Do not enable payout execution until the ledger, admin authorization, settlement process, and provider terms are approved.

## Positive controls observed

- Core admin RPCs checked the current user through `app_is_admin()`.
- Manual payment review functions lock the submission/order rows, validate order/customer/amount/currency/provider/reference consistency, and record the reviewer.
- Gateway-paid function is restricted by ACL to service_role and checks provider details against a pending order.
- Free-claim function checks authentication, published status, zero price, self-claim restriction, and existing purchase.
- Pending paid-order function checks authentication, published status, positive price, and prevents self-purchase.
- Product-file helper checks admin or seller ownership and only allows seller management for non-published states.
- Creator earnings trigger is internal (postgres-only execute ACL) and idempotent per order item via conflict handling.

## Required next verification

1. Obtain an isolated local Supabase stack from a machine with Docker-compatible runtime and Supabase CLI.
2. Recreate a reviewed, sanitized schema/migration baseline; never dump production user data or secrets into the test environment.
3. Run buyer, creator, admin, service-role, and anonymous tests against local-only synthetic accounts.
4. Implement the hardening changes on a separate branch, review the generated migration, and verify function ACLs and behavior locally.
5. Keep creator onboarding, messaging, payout execution, and all paid checkout disabled until their separate release gates pass.

## Status

- [x] Read-only public SECURITY DEFINER inventory captured.
- [x] Selected core function definitions reviewed.
- [ ] Full authenticated negative/positive test matrix passed.
- [ ] Recommended hardening implemented and verified in isolation.
- [ ] Production migration reviewed and separately approved.

No production changes were made during this audit.
