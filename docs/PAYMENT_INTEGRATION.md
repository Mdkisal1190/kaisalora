# KAISALORA payment integration blueprint

## Current state

Only sandbox checkout is configured. The repository does not contain live merchant approval or live gateway credentials. Sandbox credentials are configured in the Cloudflare Worker environment; no real money can be collected. Do not collect money until a merchant account is approved and the full server-side flow has been tested.

## Intended first gateway

SSLCommerz is the first Bangladesh gateway candidate, subject to current merchant eligibility, contract terms, supported business model, settlement rules, and fees. Do not assume marketplace split settlement or automatic creator payouts are supported.

## Required server flow

1. A signed-in customer asks to buy a published paid product.
2. The server reads the product price and currency from Supabase; it never trusts a browser-supplied amount.
3. The server creates a pending order and its order item, then creates a hosted checkout session with the provider.
4. The browser is redirected to the provider's hosted checkout. A success/return URL is only a user-experience signal; it must never mark an order paid.
5. The provider sends a server-to-server notification (IPN/webhook), or the server independently validates the transaction using the provider's official validation API.
6. The server verifies successful status, transaction reference, order mapping, exact amount and currency. It then calls `app_mark_order_paid_from_verified_gateway` using the Supabase service-role client.
7. Only a verified `paid` order grants download access. Existing RLS and private storage checks remain the access-control boundary.

## Database foundation

Migration `20261203000200_verified_payment_foundation.sql` adds:
- a unique provider + transaction-reference index to prevent one gateway transaction being attached to multiple orders;
- a private webhook-event ledger with provider event de-duplication;
- a service-role-only RPC that checks the pending order, exact amount and currency, and supports safe retries for the same verified transaction.

This migration has been applied to the connected Supabase project. The verified-payment function is restricted to `service_role`; the webhook ledger has RLS enabled and no public policies.

## Backend endpoint implementation status

- `POST /api/payments/sslcommerz/create`: implemented as a sandbox-only route using `https://sandbox.sslcommerz.com/gwprocess/v4/api.php` (the official v4 sandbox initiation endpoint); requires an authenticated buyer, reads the published product price from Supabase, and creates a pending order through restricted database RPCs.
- `POST /api/payments/sslcommerz/ipn`: implemented as a sandbox-only route; validates directly with the provider API, checks transaction ID, amount, currency and risk level, then records the notification and marks the order paid through the service-role-only RPC.
- Return, cancel and fail handlers: implemented as display-only handlers; they never mark an order paid.

- Provider callback URLs are pinned to the canonical production origin `https://kaisalora.mdayas9269.workers.dev`; they are not derived from the incoming request Host header.

The create/IPN routes are not operational until sandbox credentials and the server-only Supabase service-role secret are configured. Paid checkout remains disabled in the product UI.

## Manual bKash payment workflow

The paid-product page now supports a manual transaction-submission flow, provided the deployment has an authorized KAISALORA business bKash collection number configured as `NEXT_PUBLIC_KAISALORA_BKASH_NUMBER`.

1. The signed-in buyer creates a pending order. The database reads the product price and currency; the browser cannot set the amount.
2. The page displays the configured business collection number, exact BDT amount, and order reference.
3. After paying through the payment method supported by that authorized business account, the buyer submits the bKash transaction ID.
4. The database records the submission as `submitted`; it does not mark the order paid.
5. An administrator independently confirms the transaction in the authorized business account and approves or rejects it in `/admin`.
6. Only approval marks the order `paid`. Existing purchase checks and private storage policies then allow the download.
7. A rejected submission clears the pending order's payment reference so the buyer can submit a corrected transaction ID.

Migration `20261204000100_manual_bkash_payment_review.sql` creates the RLS-protected submission ledger and buyer/admin RPCs. The migration is applied to the connected Supabase project. The buyer UI remains disabled until an approved business bKash number is configured. Do not configure a personal peer-to-peer number for commercial collections; confirm that the account type and use are authorized by bKash.

## Security and release checklist

- Keep merchant secrets and Supabase service-role key in Cloudflare encrypted secrets, never in browser code, GitHub source, screenshots, or chat.
- Never use a browser-provided amount, currency, product owner, order status, or transaction status as authoritative.
- Validate provider status, transaction ID, amount, currency, and the matching pending order server-side.
- Make IPN processing idempotent; safely handle duplicate and out-of-order notifications.
- Keep downloads unavailable until the order is paid in the database.
- Test success, failure, cancellation, tampered amount, wrong currency, duplicate notification, invalid signature/validation, and delayed notification in the provider sandbox.
- Confirm merchant approval, settlement, refund/dispute handling, and whether creator payouts are supported before enabling production checkout.
- Keep paid checkout visibly disabled until all checks pass.

## Official provider reference

SSLCommerz developer documentation: https://developer.sslcommerz.com/doc/v4/
