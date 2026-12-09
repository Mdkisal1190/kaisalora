# KAISALORA Payment Readiness — MoneyBag Review

Status: planning/staging only. No live collection or creator payouts are enabled.

## Current integration findings

- The repository contains an SSLCommerz sandbox checkout and sandbox-only IPN validation.
- The product page currently offers a manual mobile-wallet submission flow; submissions require administrator review before an order is marked paid.
- The current connected Supabase project schema does not match the marketplace schema assumed by the repository's payment migrations and routes. In particular, the database currently has `orders.user_id / total / subtotal`, while repository routes expect `orders.customer_id / total_amount`; products use `owner_id` in the database while routes expect `seller_id`. Do not apply the existing marketplace payment migrations to this project until a deliberate schema reconciliation is completed.
- Therefore, this branch does not enable live payment, alter production database tables, or change deployment settings.

## BDT 1,000 example for MoneyBag

This is a proposed review example, not an approved settlement arrangement.

1. Customer selects one digital product priced at BDT 1,000.
2. KAISALORA creates a pending order and displays the seller, product, amount, and payment status.
3. The customer is redirected to a payment provider only after MoneyBag confirms the permitted merchant model and provides approved merchant credentials.
4. The provider confirms payment to the merchant account identified in the written agreement.
5. KAISALORA records the verified transaction and order status. A browser redirect alone must never mark an order as paid.
6. Refunds are initiated by the legally responsible seller/merchant under the provider agreement and applicable policy.
7. Creator settlement and KAISALORA commission are calculated only under a split-settlement or payout method explicitly approved in writing by MoneyBag.

## Questions MoneyBag must confirm

- Can each creator be onboarded as the merchant and receive direct settlement?
- If KAISALORA is the merchant of record, can MoneyBag support marketplace collections and later creator payouts?
- Can MoneyBag split a BDT 1,000 payment between creator proceeds and KAISALORA commission? What are the fees, settlement timing, reserves, refund and chargeback rules?
- Who must issue the customer invoice/receipt and handle refunds?
- What business and creator documents are required for each supported model?

## Safe implementation sequence

1. Confirm the merchant-of-record and settlement model in writing.
2. Reconcile the actual Supabase schema with the application code in a separate reviewed migration.
3. Implement provider-specific checkout, server-side callback validation, idempotent payment events, refunds, and creator ledger/payout records for the approved model.
4. Test sandbox success, failure, cancellation, duplicate callbacks, amount/currency mismatch, and refund scenarios.
5. Launch live only after business onboarding, provider approval, credentials, and legal requirements are complete.
