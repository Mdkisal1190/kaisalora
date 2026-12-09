# KAISALORA payment integration status

Checked against the live Supabase project on 2026-12-09.

## Current truth

- The repository already contains an SSLCommerz integration blueprint and old sandbox create/IPN code.
- The connected live database does **not** contain the payment columns, payment RPCs, webhook ledger, or manual-payment submission table used by those older routes.
- The live `orders` table uses `user_id`, `status`, `currency`, `subtotal`, and `total`. Its status values include `pending`, `completed`, `cancelled`, and `refunded`.
- The live `order_items` table uses `product_title`, `unit_price`, and `quantity`.
- The live `products` table uses `owner_id`, not `seller_id`.
- The live schema migration ledger contains migrations through 2026-12-06 for products, profile security, settings access and policy cleanup. It does **not** contain the old payment foundation, pending paid order, bKash manual-payment, or Nagad migrations.
- No live payment RPCs were found.
- Paid checkout is disabled in the product UI and the create endpoint returns HTTP 503. The IPN endpoint is also disabled in this branch until it can be reconciled with the live schema.
- No production gateway credentials or merchant approval were verified.

## Existing work — do not duplicate

These files/features already exist in the repository:
- `docs/PAYMENT_INTEGRATION.md` (this reconciled status replaces the earlier inaccurate claims)
- SSLCommerz create, IPN, return, cancel and fail route files
- `app/product/[id]/paid-checkout-button.js`
- `app/product/[id]/manual-payment.js`
- `20261203000200_verified_payment_foundation.sql`
- `20261203000300_secure_pending_payment_orders.sql`
- `20261204000100_manual_bkash_payment_review.sql`
- `20261204200000_add_nagad_manual_payment.sql`
- Admin payment-review UI and settings UI

These are existing repository implementations, not evidence that the live system is ready. The old SQL expects `customer_id`, `total_amount`, `seller_id`, `price_at_purchase`, and `paid`, which do not match the connected database. Do not apply those migrations as-is.

## Safe implementation plan

1. Keep checkout and payment notifications fail-closed while live schema is mismatched.
2. Add one reconciled, additive payment migration based on the real `user_id`, `total`, `unit_price`, and `completed` schema. It must include a unique provider transaction reference, webhook event idempotency, server-only verified-payment function, exact amount/currency checks, and safe pending-order creation. Do not mark orders completed from a browser redirect.
3. Reconcile buyer checkout, IPN validation, order history, download policies, and Admin review UI to that single schema.
4. Run automated build and sandbox tests: success, cancel, failure, duplicate notification, wrong amount, wrong currency, unknown transaction, delayed callback, and retry.
5. Only after a lawful merchant account is approved, configure secrets in the hosting provider's encrypted server-side environment and enable live checkout.
6. Decide marketplace settlement/creator payouts with the gateway in writing. Do not assume one merchant account can automatically split creator funds.

## Bangladesh merchant and account requirements

The gateway must confirm current merchant eligibility, business account type, settlement account, fees, refunds/disputes, and marketplace/funds-flow support. Since the project owner is under 18, merchant onboarding and any bank/business identity steps must be handled by an appropriately authorized adult/guardian and must follow the provider's actual requirements. Do not misstate age or use another person's identity without authorization.

## Secrets and safety

- Never place store passwords, API secrets, or Supabase service-role keys in browser code, public settings, GitHub source, or chat.
- Never trust a browser-supplied amount, currency, product owner, order status, or transaction status.
- A provider return URL is not proof of payment.
- Do not enable manual wallet payments until the authorized business merchant number and server-side review workflow are confirmed.
- No live database changes or production deployment were made during this status check.
