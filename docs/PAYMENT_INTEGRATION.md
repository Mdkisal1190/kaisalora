# KAISALORA payment integration status

Checked against the connected Supabase project and Moneybag's current public developer contract on 2026-12-09.

## Selected gateway

KAISALORA's selected gateway is **Moneybag**. Do not build a new SSLCommerz integration. The repository still contains old SSLCommerz-named routes; these are legacy placeholders and must remain disabled until removed or replaced by the Moneybag implementation.

Official Moneybag contract:
- Checkout: `POST /api/v2/payments/checkout`
- Verification: `GET /api/v2/payments/verify/{transaction_id}`
- Sandbox base URL: `https://sandbox.api.moneybag.com.bd`
- Authentication header: `X-Merchant-API-Key`
- Checkout returns a hosted `checkout_url`, `session_id`, and expiry. Redirect only to the exact returned URL.
- Verification response includes `verified`, `status`, `transaction_id`, `order_id`, `amount`, and `currency`.
- Webhooks sign `timestamp.raw_body` with HMAC-SHA256 and provide `X-Webhook-Signature`, `X-Webhook-Timestamp`, `X-Webhook-Event-Type`, and `X-Webhook-Event-Id`.

Sources:
- https://developers.moneybag.com.bd/docs/payments/checkout
- https://developers.moneybag.com.bd/docs/payments/verification
- https://developers.moneybag.com.bd/docs/webhooks
- https://developers.moneybag.com.bd/docs/production-readiness

## Current database truth

- The live `orders` table uses `user_id`, `status`, `currency`, `subtotal`, and `total`. Status values include `pending`, `completed`, `cancelled`, and `refunded`.
- The live `order_items` table uses `product_title`, `unit_price`, and `quantity`.
- The live `products` table uses `owner_id`, not `seller_id`.
- No live Moneybag payment columns, payment RPCs, webhook event ledger, or manual-payment submission table were found.
- The old payment migrations expect legacy names such as `customer_id`, `total_amount`, `seller_id`, `price_at_purchase`, and `paid`; they do not match the live schema and must not be applied as-is.
- Existing SSLCommerz create and IPN routes in this branch return HTTP 503. The customer return route only redirects to a pending state and is not proof of payment.
- Latest CI for branch head `9ae8f07c66e6fdabff0c7ddfddbba243cdbc295d` completed successfully. This is a code-build result, not a payment sandbox test.

## Safe Moneybag implementation plan

1. Keep checkout disabled until the Moneybag route and database migration are reviewed and sandbox-tested.
2. Add an additive migration based on the actual live `user_id`, `total`, `unit_price`, and `completed` schema. Store a unique Moneybag order/transaction reference and idempotent webhook event IDs. Do not weaken the existing profile-role guard or RLS.
3. Create pending orders server-side. Calculate prices from trusted product rows; never accept browser-provided totals, currency, seller IDs, or status.
4. Call Moneybag checkout only from the server using a server-side `MONEYBAG_MERCHANT_API_KEY`. Never expose this key in browser code, public settings, GitHub, logs, or chat.
5. Redirect to the exact `checkout_url` returned by Moneybag.
6. On return or webhook, verify the transaction from the backend. Confirm the transaction is verified and its order ID, amount, and currency exactly match the stored pending order before changing it to `completed`.
7. Verify webhook HMAC against the unmodified raw request body, compare signatures in constant time, enforce a replay window, and record event IDs before processing. Duplicate events must not fulfill twice.
8. Test success, cancel, decline, timeout, duplicate webhook, wrong amount, wrong currency, wrong order ID, and delayed notification in sandbox.
9. Only enable production after merchant approval, production credentials, security review, and explicit deployment approval.

## Merchant, age, and marketplace constraints

Moneybag's merchant onboarding requires accurate business, ownership, tax, compliance, website/app, and bank-account information. As the project owner is under 18, an appropriately authorized adult/guardian must handle any merchant application and identity/banking steps, following Moneybag's actual requirements. Never misstate age or use another person's identity without authorization.

Moneybag's public availability guide does not document public payout/refund APIs. Do not promise automatic creator split payments or payouts. Confirm marketplace settlement and creator-funds flow with Moneybag in writing before enabling multi-vendor paid sales.

## Secrets and production safety

- Do not place API keys or webhook secrets in public client code, `NEXT_PUBLIC_*` variables, public settings, source control, or chat.
- A browser redirect is never proof of payment.
- A timeout is not proof that payment failed; verify before retrying money movement.
- No live database changes, merchant credentials, real payments, or production deployment were performed as part of this audit.
