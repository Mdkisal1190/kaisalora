# KAISALORA Marketplace Roadmap

**Product direction:** A real multi-vendor digital marketplace — not just a brochure website.
**Promise:** Create. Discover. Sell.
**Current phase:** Foundation audit and safe architecture planning. This document does not enable live payments or authorize launch.

## 1. Marketplace roles

- **Buyer:** browse, search, purchase, access purchased downloads, view order history, request support/refunds.
- **Creator/seller:** apply to sell, manage a storefront, submit products, see sales and earnings, request payouts after eligibility.
- **Admin/operator:** review creators and products, manage categories, orders, disputes, commission rules, payouts, and audit records.

## 2. Money flow (target model; provider approval required)

For each paid order, store an immutable financial snapshot:
- gross item amount and currency;
- platform commission rate and amount;
- creator net earning;
- gateway fee (when known);
- refund/chargeback adjustments;
- settlement and payout status.

Illustrative calculation only: on a BDT 1,000 sale with a hypothetical 10% platform commission, platform commission is BDT 100 and creator gross earning is BDT 900 before gateway fees, refunds, tax, or other agreed adjustments. The actual rate and who receives/settles funds must be agreed in writing with the payment provider and legal/business adviser.

Do not treat a successful browser redirect as proof of payment. Only a verified server-to-server provider notification, checked against amount, currency, order, transaction identity and provider status, may mark an order paid. Prevent duplicate webhook processing with unique event/transaction identifiers.

## 3. Required marketplace capabilities

### Buyer
- product discovery, categories, search, product detail;
- secure checkout and clear order status;
- purchased library and private, authorized downloads;
- receipts/order history and support/refund route.

### Creator
- creator application and approval;
- storefront/profile;
- product upload, draft/submission/review/publish lifecycle;
- sales, gross revenue, commission, net earnings and payout history;
- payout request only after funds are settled and minimum/identity requirements are satisfied.

### Admin
- creator and product moderation;
- order/payment reconciliation;
- configurable, versioned commission rules;
- refund/chargeback handling;
- payout approval and audit trail;
- dashboard reporting and abuse controls.

## 4. Suggested data model (design target, not applied)

Keep existing canonical names where possible: `products.owner_id`, `orders.user_id`, `orders.subtotal`, and `orders.total`. Do not copy payment code that assumes `seller_id`, `customer_id`, or `total_amount` without an explicit compatibility migration.

Add/review the following entities only after schema and RLS design:
- creator applications / seller profile and payout eligibility;
- order payment attempts and provider transaction references;
- payment webhook event inbox with idempotency;
- per-order-item financial snapshots (gross, commission rule/rate, commission amount, creator net);
- creator ledger entries (pending, available, reversed, paid);
- payout requests and payout transactions;
- refunds/chargebacks and adjustment records;
- commission rule history.

Financial ledger entries should be append-only; corrections should be reversing/adjustment entries, not edits to historical money movements. Use database transactions/RPCs for state transitions and enforce access through RLS plus server-side authorization.

## 5. Known implementation blockers from current audit

The connected Supabase schema uses:
- `products.owner_id`, not `products.seller_id`;
- `orders.user_id`, not `orders.customer_id`;
- `orders.total` and `orders.subtotal`, not `orders.total_amount`;
- `site_settings(setting_key, setting_value)`, not a row with `id=1` and direct bKash/Nagad columns.

The current product detail page selects `seller_id` and `thumbnail_url`, then queries a `creators` table and direct payment fields from `site_settings`. These do not match the connected project's inspected schema. Therefore product checkout and creator display need schema reconciliation before enabling paid orders.

All inspected public tables had RLS enabled, but RLS being enabled alone does not prove policies are correct. Review policies, storage object policies, RPC grants, private bucket access, and service-role usage before launch.

## 6. Delivery sequence

1. **Schema and security reconciliation:** inspect all app queries, migrations, RLS policies, storage policies, and RPCs against the connected project. No live payment changes.
2. **Marketplace foundation:** make product, creator, buyer, admin, and order flows consistently use the canonical schema; test with free products and test accounts.
3. **Ledger and commission:** implement auditable per-item snapshots and creator balance states; test rounding, multiple creators in one cart, refunds, chargebacks and duplicate events.
4. **Provider sandbox:** integrate only after written provider guidance confirms merchant-of-record, creator settlement, split payouts, supported currencies, fees and refunds. Test callbacks/IPN and reconciliation.
5. **Creator payout operations:** build eligibility, payout request, admin review, transaction references, receipts and reconciliation. Never show pending earnings as withdrawable.
6. **Controlled web launch:** publish terms, privacy, refund, creator agreement, support and contact information; launch only after adult/legal business onboarding and payment-provider approval are satisfied.
7. **Ads:** apply to an ad network only after policy-compliant content, consent/privacy requirements and sufficient genuine traffic; ads are not a substitute for marketplace payment readiness.
8. **Android app:** build a mobile app/PWA wrapper or native app after the web flows are stable; account for Play Console age/account rules, app policies, digital-goods billing rules and country/payment availability before submission.

## 7. Launch gates

Do not call the marketplace payment-ready until:
- database schema and application queries match;
- RLS and private file access tests pass for buyer, creator, admin and anonymous users;
- payment provider confirms the legal merchant and settlement model in writing;
- sandbox success/failure/pending/duplicate/refund cases pass;
- ledger totals reconcile exactly with orders and provider statements;
- creator payout process and terms are approved;
- required business, tax, identity and age/guardian requirements are lawfully met.

## 8. Immediate next engineering task

Perform a read-only inventory of every route/component that queries `products`, `orders`, `creators`, `site_settings`, and payment RPCs. Produce a mismatch matrix and a migration plan. Do not alter production data or enable live checkout during this audit.
