# KAISALORA — Free Isolated Testing Runbook

## Purpose

Prepare safe verification for buyer, creator, admin, product-report, payout, dispute, and messaging workflows without paying for a Supabase branch and without writing test data to the production project.

This document is a test plan, not evidence that the workflows have passed.

## Non-negotiable safety rules

- Never use the production Supabase project for destructive, simulated, or cross-account tests.
- Never create fake buyer/admin accounts in production.
- Never use a real person's identity, NID, bank account, or payment details as test data.
- Never expose a Supabase service-role/secret key in browser code, GitHub logs, screenshots, or committed files.
- Keep paid checkout, creator onboarding, creator payouts, and private messaging unavailable until their legal, operational, and security gates are approved.
- Do not create a paid Supabase branch or paid service to run this plan.
- The separate Supabase project `sdwukvpgblwlnwhbibic` is out of scope and must not be accessed.

## Current repository baseline

- The repository CI workflow builds the Next.js app for Cloudflare and runs `npm audit --omit=dev --audit-level=moderate`.
- The repository package scripts currently provide `dev`, `build`, `preview`, `deploy`, `cf-typegen`, `start`, and `lint`; no dedicated automated test script was present at the time this runbook was prepared.
- No `supabase/config.toml` was found at the repository root.
- Therefore, authenticated buyer/admin end-to-end tests are not yet runnable from the current CI configuration.

## Free test-environment decision

Use an isolated local Supabase stack only when a machine with Docker and the Supabase CLI is available. The stack must be initialized from a reviewed, sanitized schema/migration set and must use disposable local credentials and synthetic records only.

If no suitable local machine is available, keep work at the static/code-review and CI-build stage. Do not substitute production for staging. Do not claim authenticated tests passed until a genuinely isolated auth + database + storage stack has been exercised.

## Test identities and data

Create synthetic accounts only in the isolated environment:
- Buyer: `buyer-test@example.invalid`
- Creator applicant: `creator-test@example.invalid`
- Admin: provisioned only through a reviewed local-only seed or secure local procedure; never by setting a public user-editable metadata field.
- Use random local passwords generated for the test run; do not commit them.

Use clearly synthetic products and files. No real customer records, real payment references, or personal documents.

## Verification order and acceptance criteria

### 1. Baseline and access control
- Confirm every exposed public table has RLS enabled.
- Review policies for ownership checks, admin-only operations, and both `USING` and `WITH CHECK` on updates.
- Review views for RLS bypass behavior.
- Review every SECURITY DEFINER function for explicit authorization, safe search_path, schema-qualified objects, and restricted EXECUTE grants.
- Confirm private product files are inaccessible to anonymous users and unrelated buyers.

### 2. Product reports
- Buyer can report a published product while signed in.
- Buyer cannot report unpublished or nonexistent products.
- Buyer cannot read another buyer's report or private review notes.
- Non-admin cannot read the admin queue or change report status.
- Admin can review and resolve/dismiss a report with a private note.
- A failed private-note write must be clearly distinguished from a successful status update.

### 3. Creator application and approval
- Applicant can submit only their own application.
- Applicant cannot approve themselves or change verification/admin fields.
- Only an authorized admin can approve/reject.
- Rejected/pending creators cannot publish products.
- Public profile visibility must not expose private application data.

### 4. Earnings and payouts
- Earnings are derived only from verified paid order items; free claims and pending orders produce no payable earnings.
- Creator cannot alter gross amount, fee, commission, creator amount, status, or paid timestamp.
- Creator can see only their own ledger and payout requests.
- Admin payout processing requires a verified operational process and immutable audit trail.
- Keep actual payout execution disabled until MoneyBag/provider terms, business eligibility, tax, refunds, chargebacks, and settlement responsibilities are confirmed in writing.

### 5. Buyer disputes and refunds
- Only the buyer associated with an order can open a dispute for that order.
- A dispute cannot be opened against a free/unpaid/nonexistent order.
- Evidence and private notes are visible only to authorized parties.
- Refund state changes require admin authorization and an auditable reason.
- Do not simulate live refunds or call payment provider APIs in tests.

### 6. Messaging moderation
- Only conversation members can read or send messages and access attachments.
- Blocked users cannot initiate new contact where the block policy requires it.
- Reports are private and visible only to the reporter and authorized moderators.
- Admin moderation actions are auditable.
- No messaging feature should be opened publicly before reporting, blocking, rate limits, and support escalation are tested.

## Release gates

A feature is not ready for public launch until:
1. Its isolated buyer/creator/admin tests pass.
2. RLS, storage, and function authorization have been reviewed.
3. Build and dependency checks pass.
4. Failure states and support escalation are tested.
5. Legal/payment requirements are satisfied where money or creator onboarding is involved.
6. The change is reviewed and explicitly approved before production deployment.

## Status

- [x] Free GitHub test branch created for this runbook.
- [ ] Isolated local Supabase stack initialized and verified.
- [ ] Synthetic buyer/admin sessions created in isolated environment.
- [ ] Security function audit completed with per-function findings.
- [ ] Product-report buyer/admin end-to-end tests passed.
- [ ] Creator application and approval tests passed.
- [ ] Earnings ledger and payout authorization tests passed.
- [ ] Buyer dispute/refund authorization tests passed.
- [ ] Messaging, attachment, blocking, and reporting tests passed.

Do not mark a checkbox complete without recorded test evidence.
