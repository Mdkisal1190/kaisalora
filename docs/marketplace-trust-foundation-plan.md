# KAISALORA Marketplace Trust Foundation — Implementation Plan

Status: planning document only. No production database, customer records, orders, products, storage objects, or payment settings were changed.

## Mission

- Creator dignity: transparent eligibility, clear product review, notice and appeal, accurate earnings.
- Buyer confidence: accurate listings, verified purchases, private evidence-based complaints, refund/dispute handling.
- Sustainable growth: creator onboarding, safe publishing, auditable commissions, compliant settlement and payouts.

## Verified current-state audit

The original KAISALORA Supabase project was inspected read-only. The separate KAISALVORA project was not accessed.

- Existing tables include `creators`, `products`, `orders`, `order_items`, `creator_earnings`, `creator_payouts`, `conversations`, `messages`, and `message_reports`.
- Creator approval is guarded by a database trigger. Public creator visibility is restricted to approved profiles.
- Product inserts require the creator role; seller edits to published product content return the product to pending review.
- Digital product file access is restricted to admins, owners, and purchasers.
- Creator earnings are recorded when a non-free order changes to paid. The current trigger reads a platform commission rate and falls back to 10%.
- Earnings and payout rows currently have owner/admin SELECT policies in the inspected policy set. No creator self-service payout request flow was verified.
- Current public creator and selling pages say applications are not open. Messaging pages say private messaging is not enabled.
- The database has no tables named `reviews` or `product_reports` in the inspected public schema.
- `message_reports` exists, but this is not a general buyer/product complaint or dispute system.
- Payment checkout remains disabled pending MoneyBag's written approval and all legal/merchant prerequisites.

## Gaps to close before opening creators

1. **Creator application and eligibility**
   - Add a private application record with applicant, country, store details, portfolio, status, reviewer, timestamps, decision reason, and appeal state.
   - Never collect identity documents in public profile fields or ordinary chat.
   - Keep approval and verification changes admin-only; applicants can read their own application and submit allowed updates only.
   - Establish age/guardian and merchant eligibility checks under applicable law before accepting commercial sellers.

2. **Product submission and moderation**
   - Define draft → submitted → in_review → approved/published or rejected → appeal lifecycle.
   - Preserve submitted snapshots and moderation decision history.
   - Require rights/originality declaration, clear product description, file-type/size limits, malware scanning, and private storage.
   - Any material edit to a live listing must return it to review.

3. **Buyer protection**
   - Add a product/order report case system with reason categories, private evidence references, both-party response windows, reviewer decisions, and appeal records.
   - Add refund/dispute states tied to real orders and provider references; no fabricated payment success.
   - Reviews must be tied to completed eligible purchases, with moderation against spam, conflicts, harassment, and retaliation while preserving honest criticism.

4. **Creator earnings and settlement**
   - Keep a ledger that is immutable to creators and ordinary admins; adjustments must be separate, reasoned, and audited.
   - Make commission configuration explicit and versioned per order item; do not rely on a silent fallback rate for commercial launch.
   - Define seller of record, invoice issuer, refund/chargeback liability, settlement schedule, reserves, minimum payout, currencies, and provider fees in writing with MoneyBag.
   - Payout requests must not be available until merchant eligibility, provider approval, and legal operator are confirmed.

5. **Operational readiness**
   - Add a restricted moderation/admin queue, audit log, escalation and appeal workflow.
   - Publish real support and privacy contact details before commercial launch.
   - Test RLS as anonymous, buyer, approved creator, unapproved applicant, and admin; test storage access and IDOR attempts.
   - Add backup/restore and incident-response procedures.

## Proposed implementation sequence

- Phase A: finalize data model, constraints, indexes, RLS matrix, and threat model. No production writes.
- Phase B: implement additive schema migration and tests on a separate staging project only after explicit approval. Never use the unrelated KAISALVORA project.
- Phase C: build application, product review, report/dispute, and appeal interfaces against staging.
- Phase D: test buyer/creator/admin permissions, upload scanning, download authorization, refund states, and audit trails.
- Phase E: enable seller onboarding only after adult/legal operator, merchant approval, support process, and written settlement terms are confirmed.
- Phase F: enable paid checkout only after end-to-end sandbox and live-provider verification.

## Release gates

- No payment activation before MoneyBag's written approval and merchant onboarding requirements are satisfied.
- No creator registration opening before application, review, appeals, moderation, and support are operational.
- No public claims that reports, appeals, refunds, payouts, or messaging are live until each is implemented and tested.
- Do not modify or delete existing user data as part of additive migrations.
- Production database changes require explicit approval for the specific migration after the SQL and rollback plan are reviewed.
