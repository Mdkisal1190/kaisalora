# KAISALORA Marketplace Launch Readiness Checklist

Date: 2026-12-10  
Branch: `global-marketplace-foundation-plan`  
Status: preparation only — **not approved for launch**.

This checklist separates code preparation from live acceptance. A checkbox is marked complete only when there is a recorded verification result. A successful build is not proof that a feature works against real accounts.

## 1. Build and repository checks

- [x] Targeted ESLint for messaging routes/components passes on the implementation commit.
- [x] Cloudflare Workers production build passes on the implementation commit.
- [x] Production dependency audit passes on the implementation commit.
- [ ] Re-run and pass CI on the current documentation-updated branch head.
- [ ] Review all PR changes and resolve any review comments.
- [ ] Keep the pull request in draft until live acceptance tests are complete.

Latest fully verified implementation commit: `f363b9bfd98ba90334cdc128a1ef7f0b95a01cff`. A later documentation-only commit also updated the audit; its CI must be checked separately.

## 2. Marketplace roles and catalogue

- [ ] Verify the approved-creator directory displays only approved creators and links to the correct public stores; current draft code now queries approved creators only.
- [ ] Verify the new public creator storefront route against approved, pending and unrelated creator records; current draft code replaces the old redirect placeholder.
- [ ] Verify the new creator-contact entry points on product details and public profiles with signed-out and buyer accounts; current draft code mounts the start-conversation component on both.
- [ ] Confirm the generic conversation clearly communicates that product context is not attached yet.
- [ ] Design product-context messaging only after migration-history reconciliation and a reviewed nullable `conversations.product_id` migration.
- [ ] Verify KAISALORA-owned products and approved creator products appear in the same catalogue without confusing ownership.
- [ ] Verify each public creator profile shows only approved, intentionally public fields.
- [ ] Verify private email, identity, banking, payout, moderation and account-security fields never appear in public responses.
- [ ] Verify creator onboarding remains closed until adult/legal owner eligibility, country support and provider requirements are resolved.
- [ ] Verify product submissions remain moderated and unpublished products are not publicly discoverable or downloadable.

## 3. Buyer and creator messaging acceptance matrix

Use two separate controlled test accounts: one buyer and one approved creator. Never exchange account passwords in chat. Use test-only accounts and resettable test content.

| Scenario | Expected result | Status |
|---|---|---|
| Signed-out visitor opens inbox | Redirect to sign-in | Not tested |
| Buyer opens inbox | Only conversations where buyer is customer | Not tested |
| Creator opens inbox | Only conversations where creator is creator | Not tested |
| Buyer starts a creator conversation | One conversation is created or existing one reused | Not tested |
| Unrelated signed-in user guesses conversation URL | Not found / no data disclosure | Not tested |
| Participant sends text | Message appears to both participants | Not tested |
| Non-participant reads messages | RLS denies access | Not tested |
| Recipient opens unread conversation | Only incoming messages become read | Not tested |
| Sender attempts to mark own message read | RLS denies update | Not tested |
| User blocks conversation partner | New messages are denied by database policy | Not tested |
| Blocked user tries to message | Insert is denied by database policy | Not tested |
| Participant reports a message | Report is created once and confirmation shown | Not tested |
| Non-participant reads report | RLS denies access | Not tested |
| Participant uploads allowed image/PDF | Private upload and participant-only access | Not tested |
| User uploads disallowed/oversized file | Client rejects; server policy also protects storage | Not tested |
| Unrelated user requests attachment | Access denied | Not tested |
| Signed attachment URL expires | Old URL no longer grants access | Not tested |
| Realtime connection drops | UI can recover by refreshing messages | Not tested |
| Mobile narrow-screen chat | Compose, attachment and scroll remain usable | Not tested |

## 4. Messaging implementation boundaries

- Inbox and conversation routes are implemented only in draft PR #26.
- Conversation/message reads use the public anon-key client and rely on existing row-level security. Do not replace this with service-role reads.
- Creator-side inbox labels the buyer as “Customer” because the current profile policy does not permit exposing customer profile details to creators. Preserve that privacy boundary unless a reviewed, minimal public-display policy is intentionally designed.
- Product-linked messaging is not implemented because the hosted `conversations` table has no `product_id`. The product detail page and public creator profile now mount a creator-contact action in draft code, but these changes require current-head CI and live RLS tests. The thread is generic and does not include product context. See `docs/marketplace-ui-route-audit-2026-12-10.md`.
- Do not add a product foreign key or apply DDL until migration history has been reconciled.
- The chat UI uses private storage and one-hour signed URLs; verify the actual expiry and object policies with separate accounts.
- Add abuse throttling, retention rules and moderator audit controls before opening messaging to the public.

## 5. Database migration reproducibility gate

Current read-only comparison:
- Hosted Supabase ledger: 29 applied records.
- GitHub main: 16 tracked migration SQL files.
- 16 hosted-applied migration names have no matching SQL file on main.
- 3 tracked SQL files have no matching applied name in the hosted ledger.
- 10 of 13 shared names have timestamp drift.

Required before any production DDL:
1. Recover exact original SQL for all hosted-only applied migrations from backups, deployment artifacts, CLI caches or the original author.
2. Determine the intent/status of the three repository-only migrations.
3. Compare actual SQL effects and object definitions; names alone are insufficient.
4. Reconstruct canonical migration history on a reviewed branch.
5. Replay on a disposable database and compare schema/policies/functions/triggers.
6. Only then prepare a separately reviewed production migration plan.

Never synthesize missing migrations from the live schema, blindly replay SQL, or mark migrations applied merely to remove drift.

## 6. Payments, earnings and legal eligibility

- [ ] Written MoneyBag partnership/merchant approval received.
- [ ] Production credentials and supported merchant flow received from provider.
- [ ] Adult/legal business owner eligibility and required identity/business documents verified by the responsible adult.
- [ ] Supported countries, currencies, seller model, settlement flow, refunds, disputes and chargebacks confirmed.
- [ ] Commission calculation and creator settlement model approved.
- [ ] Refund, fraud, dispute and customer-support procedures reviewed.
- [ ] Test-mode checkout and webhook verification completed.
- [ ] Production activation explicitly approved by the authorized owner.

Until every relevant gate is satisfied: no live checkout, no collection of customer funds, no withdrawable creator balances and no payouts. Do not bypass KYC, age, business or banking requirements.

## 7. Deployment and release

- [ ] Draft PR reviewed and approved by the repository owner.
- [ ] Current-head CI passes.
- [ ] Database migration reconciliation completed before schema-dependent release.
- [ ] Two-account messaging acceptance matrix passes.
- [ ] Mobile and desktop smoke tests pass.
- [ ] Backup and rollback plan documented.
- [ ] Explicit release approval obtained before merge/deploy.

## Current honest conclusion

The messaging routes have been connected in draft code and the implementation commit passed configured lint/build/dependency checks. This does not establish production readiness. Live two-account tests, migration-history recovery, product-context messaging, and payment/legal approval remain open gates. No production database, deployment, checkout or payout changes are authorized by this checklist.


## Multi-currency acceptance checks
- [ ] Confirm Bangladesh browser defaults to BDT when locale or timezone identifies Bangladesh; verify manual override persists after reload.
- [ ] Confirm supported currency options come from the live rate response and unavailable currencies do not silently convert.
- [ ] Verify homepage, Explore cards and product details show the selected display currency while creator listing amount/currency remain unchanged in the database.
- [ ] Verify zero-decimal JPY/KRW, two-decimal USD/EUR/BDT and three-decimal KWD/BHD formatting.
- [ ] Verify stale/unavailable rate provider falls back to original listing currency and does not block browsing.
- [ ] Confirm converted prices are indicative and never used as payment amounts.
- [ ] Confirm historical orders, creator earnings and payout records retain their transaction/ledger currency; do not convert balances into a misleading spendable amount.
- [ ] Keep checkout, refunds, commission settlement and creator withdrawals disabled until provider and legal approval.
