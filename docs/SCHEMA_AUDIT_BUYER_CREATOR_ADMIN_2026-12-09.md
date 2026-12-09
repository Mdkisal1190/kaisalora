# KAISALORA Buyer / Creator / Admin / Orders Schema Audit

**Audit date:** 2026-12-09  
**Scope:** Read-only inspection of the current `main` application files, repository migrations, and connected Supabase project `sdwukvpgblwlnwhbibic`.  
**Safety:** No database writes, migrations, production deployments, or payment activation were performed.

## Executive result

The current application and connected database are not compatible enough for a safe marketplace launch. This is not one isolated column rename: the code, checked-in migrations, live database schema, order lifecycle, creator model, and Storage bucket/policy names reflect different versions of the product.

**Do not merge payment code or apply the older payment migrations to the connected database until a deliberate reconciliation migration and tests exist.**

## 1. Live database facts verified

The connected project currently exposes these public tables:
- `profiles`: `id, display_name, avatar_url, role, created_at, updated_at`; role check currently allows `customer` and `admin`.
- `products`: `owner_id, category_id, title, slug, short_description, description, price, currency, cover_image_path, status, is_featured, published_at, created_at, updated_at`; status check allows `draft, pending, published, rejected, archived`.
- `orders`: `user_id, order_number, status, currency, subtotal, total, created_at, updated_at`; status check allows `pending, completed, cancelled, refunded`.
- `order_items`: `order_id, product_id, product_title, unit_price, quantity, created_at`.
- `product_files`: `product_id, storage_path, file_name, file_size_bytes, mime_type, created_at`.
- `categories, deals, games, site_settings`; site settings is a key/value table: `setting_key, setting_value, updated_at`.

The live database does **not** list `creators`, `creator_earnings`, `creator_payouts`, or `manual_payment_submissions`.

Live private Storage buckets:
- `kaisalvora-products` (50 MiB limit)
- `kaisalvora-media` (10 MiB limit)

## 2. Mismatch matrix

| Area | Application / migration expects | Live database | Required safe direction |
|---|---|---|---|
| Product owner | `seller_id` | `owner_id` | Standardize application and all RPCs on `owner_id`; avoid a duplicate owner column unless compatibility needs prove it. |
| Product cover | `thumbnail_url` | `cover_image_path` | Decide whether the DB stores a Storage path or public URL; preferably store path and generate controlled display URLs. |
| Product files | `file_size` | `file_size_bytes` | Update queries/inserts to canonical live name or add a deliberate compatibility view. |
| Product role | `creators` table | No live `creators` table | Use `profiles` plus a new creator application/store table, designed explicitly. |
| Profile role | creator code expects `creator` role | live check allows only customer/admin | Add creator role only alongside server-side approval flow and hardened role updates. |
| Orders buyer | `customer_id` | `user_id` | Standardize on `user_id`. |
| Order amount | `total_amount` | `total` and `subtotal` | Standardize on `subtotal/total`; snapshot item price/quantity. |
| Order item price | `price_at_purchase` | `unit_price`, `quantity`, `product_title` | Use the live snapshot fields and calculate line total consistently. |
| Order success status | code/migrations expect `paid` | live check allows `completed` | Define one state machine and migrate constraints/RPCs atomically. Do not translate status ad hoc in UI. |
| Creator earnings | `creator_earnings.creator_amount` | no table | Design an append-only ledger after seller attribution and payment flow are defined. |
| Creator payouts | `creator_payouts` | no table | Design payout request/settlement tables after provider approves funds flow. |
| Manual payment | `manual_payment_submissions` + RPC | no table found | Keep disabled until a reviewed, auditable implementation exists. |
| Site settings | many direct columns and `id=1` | `setting_key/setting_value` | Read/write typed key/value records or intentionally migrate to a typed settings table. |
| Digital file bucket | `digital-products` | `kaisalvora-products` | Update code/policies consistently; keep private. |
| Cover bucket | `product-media` | `kaisalvora-media` | Update code/policies consistently; decide public/private access explicitly. |

## 3. Confirmed application breakpoints

### Buyer / product page
- `app/product/[id]/page.js` selects `seller_id, thumbnail_url`, queries `creators`, and reads direct bKash/Nagad columns from `site_settings`. Those do not match the live schema.
- It renders free claim or manual payment, but the payment RPCs referenced by the client are not present in the live function inventory.

### Buyer / account dashboard
- `app/dashboard/page.js` queries `orders.customer_id,total_amount`, expects order status `paid`, and reads `order_items.price_at_purchase` plus `product_files.file_size`. Live names/status differ.
- It generates signed links from bucket `digital-products`, while the live private product bucket is `kaisalvora-products`.

### Creator workspace
- `app/creator/page.js` queries missing tables `creators`, `creator_earnings`, and `creator_payouts`; products are queried with `seller_id,thumbnail_url`.
- `app/creator/workspace.js` inserts `seller_id`, updates `thumbnail_url`, writes `file_size`, uploads to `product-media`, and uses `digital-products`. These conflict with live columns and bucket names.
- UI displays a 10% platform fee, but no authoritative ledger/commission calculation is present in the inspected live schema. Treat this as display-only, not an enforceable financial rule.
- `app/sell/page.js` currently says creator applications and public seller registrations are not open, despite a creator workspace implementation.

### Admin workspace
- `app/admin/page.js` queries `seller_id`, `customer_id`, `total_amount`, payment columns, and direct settings columns. It also expects missing manual payment tables/RPC.
- `app/admin/panel.js` writes settings with `.eq("id", 1)`, updates non-existent `thumbnail_url` and `rejection_reason` fields, and relies on missing payment review RPC.
- Admin route checks `profiles.role = admin`, which is consistent with the live role set; creator access logic is not.

### Payment routes and migrations
- SSLCommerz create/IPN routes expect `seller_id`, `customer_id`, `total_amount`, payment reference columns, webhook event table, and several payment RPCs.
- The checked-in 2026-12-01 marketplace migration also assumes `seller_id`, `customer_id`, `total_amount`, a `creators` table and `paid` order status. Its assumptions do not match the connected live schema.
- The 2026-12-03 payment migrations build on those same assumptions. They must not be applied to this project as-is.
- Live public function inventory did not show the expected `app_create_pending_paid_order`, `app_submit_manual_payment`, `app_admin_review_manual_payment`, or `app_mark_order_paid_from_verified_gateway` functions.

## 4. Security observations from live RLS inventory

- RLS is enabled on the inspected public tables, but RLS being enabled is not proof of correct access.
- Current live Storage download policy joins `product_files` to `orders.user_id` and checks `orders.status = 'completed'`, which matches the live schema; application code currently looks for `paid`.
- Storage policies reference the `kaisalvora-products` and `kaisalvora-media` buckets, not the names currently used by creator/dashboard code.
- The existing storage buyer policy grants authenticated read access only when a matching completed order exists; owners have their own-folder access. Validate every route and signed URL against this policy before launch.
- The live public `site_settings` SELECT policy is unrestricted; do not store gateway secrets or private operational credentials in this table.
- The current `profiles_update_own` policy should be tested to ensure users cannot self-promote their role. Role changes must remain admin-only and server/database enforced.
- Product owner/creator and admin policies should be reviewed alongside the final canonical owner model; do not loosen policies just to make mismatched UI queries work.

## 5. Safe repair plan (ordered)

### Phase A — freeze assumptions and define canonical model
1. Keep all live checkout paths disabled.
2. Adopt live canonical names unless a reviewed reason requires otherwise: `products.owner_id`, `orders.user_id`, `orders.subtotal/total`, `order_items.unit_price/quantity/product_title`, `product_files.file_size_bytes`, key/value site settings.
3. Define one order lifecycle, e.g. pending → completed after trusted payment confirmation; cancelled/refunded as separate terminal/adjustment paths. Decide whether `completed` means payment confirmed plus entitlement granted, or split payment and fulfilment states.
4. Define creator application/store profile separately from the authenticated profile. Approval is an admin-only database operation, never a client-set role.

### Phase B — Buyer and catalogue compatibility
1. Fix product page and Explore to use `cover_image_path` and the chosen safe image URL strategy.
2. Fix dashboard order and item reads to live fields and `completed` entitlement semantics.
3. Use `kaisalvora-products` for private files and verify the owner/buyer/admin access paths.
4. Build tests for anonymous visitor, buyer without purchase, buyer with completed order, creator-owner, and admin.

### Phase C — Creator and admin foundations
1. Add creator application/store table with FK to profiles, status constraints, and admin-only approval RPC.
2. Add seller listing queries based on `products.owner_id`; keep new listings pending/draft until moderation.
3. Add creator sales views based on completed orders and immutable order-item snapshots.
4. Add typed settings helpers for key/value settings; keep payment credentials out of public-readable settings.
5. Fix admin product moderation and users/orders queries using live canonical columns. Keep all money actions behind trusted server/database procedures.

### Phase D — financial model, only after provider/legal decision
1. Add per-order-item commission snapshots, immutable ledger entries, payment attempts, webhook inbox, refund/chargeback adjustments and payout records.
2. Ensure one order can include multiple creators without misallocating revenue.
3. Use idempotent trusted-server RPCs and reconcile every ledger movement against provider statements.
4. Do not show pending creator earnings as withdrawable.
5. Implement provider integration only after written merchant-of-record, split-settlement, fees, refund and payout approval.

### Phase E — verification and launch
1. Create a disposable staging Supabase project matching the proposed migration chain.
2. Apply migrations there first; run schema diff and automated buyer/creator/admin/order tests.
3. Test private storage access, signed URL expiry, role escalation attempts, duplicate callbacks, amount/currency mismatch, refunds and multiple currencies.
4. Review all policies and grants; only then schedule a reviewed production migration with backup and rollback plan.

## 6. Immediate next implementation unit

Create a **schema compatibility PR** that changes only application query/field/bucket references which are unambiguously supported by the live schema, and separately stage any genuinely new tables/RPCs as reviewed migrations. Do not combine this with live payment activation. The creator application and financial ledger should be separate follow-up PRs after the canonical model is agreed.

## 7. Not yet verified

- Exact full definitions and grants for every live RLS helper function.
- All frontend and API route references beyond the inspected Buyer, Creator, Admin, product and payment files.
- Whether the live project has unpublished/hidden schemas or edge functions outside the inspected public function inventory.
- Provider's final approval of KAISALORA's merchant-of-record and creator settlement model.
