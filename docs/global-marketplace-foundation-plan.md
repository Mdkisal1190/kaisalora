# KAISALORA Global Marketplace Foundation Plan

Status: planning/audit document only. This file does not enable payments, seller onboarding, payouts, or production database changes.

## Product direction

KAISALORA is intended to be a worldwide digital-products marketplace from the outset:
- KAISALORA-owned products and independent creators' original products belong in one catalogue.
- Buyers worldwide should be able to discover eligible products.
- Creators from supported countries should eventually be able to apply, publish approved products, and receive payouts through compliant supported methods.
- Country/payment eligibility must be explicit; do not imply every country can transact until verified.

## Current code observations

Reviewed current application files:
- `app/page.js` presents a global marketplace vision and reads published products with `price` and `currency`.
- `app/explore/page.js` reads published products but currently selects only `id,title,description,price,currency,thumbnail_url`; it does not expose seller attribution or seller country in the catalogue response.
- `app/product/[id]/page.js` selects `seller_id` but does not display creator identity or country.
- `app/creators/page.js` says creator registration, public listings, earnings and payouts are not open.
- `app/sell/page.js` says seller onboarding is not open.
- Paid checkout is visibly disabled in the product detail page.

These observations are an application-code review, not a complete database/schema or production security audit.

## Required foundation

### 1. Unified catalogue and ownership
- Keep KAISALORA-owned products and creator-owned products in the same products catalogue.
- Define an explicit owner type/source (platform or creator) and a stable owner/creator relationship.
- Store creator display name/profile, country of residence/business registration where appropriate, product origin country, and publication status separately.
- Preserve original currency and amount as the source price; do not silently overwrite it with a converted amount.
- Add optional display-currency conversion as a presentation layer using dated exchange rates and clear rounding; checkout must later use an approved settlement currency and exact provider amount.
- Add creator attribution on product cards and product detail pages, with privacy-safe public profile fields only.

### 2. Creator onboarding and moderation
- Build creator application states: draft, submitted, under_review, approved, rejected, suspended.
- Collect only minimum information required for the current stage. Do not collect identity documents until a compliant provider/legal process and secure storage/retention policy exist.
- Require confirmation of rights to distribute each submitted product.
- Admin review before public listing; record reviewer, decision, timestamp and reason.
- Provide report/takedown flow for copyright, prohibited content, fraud and buyer-safety complaints.
- Do not promise seller availability in a country until payment, legal and support requirements are checked.

### 3. International buyer experience
- Keep English as the initial default language.
- Support country-neutral product metadata, time zones and locale-safe formatting.
- Add searchable categories, tags, creator profiles and filters.
- Keep product's original currency visible; optionally show approximate local-currency display with rate timestamp and a note that it is not the final charge.
- Add clear digital-delivery, refund, support and product compatibility information.

### 4. Money, settlement and compliance (gated)
Before paid transactions or creator payouts:
- Obtain written approval and production credentials from a payment provider that explicitly supports the platform's marketplace/split-settlement model and the relevant countries.
- Confirm who is merchant of record, who collects buyer funds, who handles refunds/chargebacks, and who is responsible for tax invoices and reporting.
- Confirm legally eligible adult/business ownership and required registrations, banking, tax and identity checks for Bangladesh and each target market.
- Define supported buyer countries, seller countries, settlement currencies, payout rails, minimum payout thresholds, fees, reserves and payout schedule.
- Implement an auditable double-entry ledger, platform commission rules, creator balances, refunds/chargebacks/reversals, payout approvals and reconciliation.
- Never treat a database balance as withdrawable money until provider settlement and reconciliation are confirmed.
- Keep checkout and payout execution disabled until all gates are approved and tested.

## Suggested implementation order

1. Database/schema audit: products, profiles, creators, roles, orders, order_items, files, admin RPCs, RLS and storage policies.
2. Write migration proposal only: ownership fields/relations, country metadata, creator application state, moderation/report records, indexes and constraints. Review in a disposable local Supabase instance.
3. Update catalogue queries and UI to show owner/creator attribution and preserve source currency.
4. Build private creator application and admin moderation workflow; keep public seller onboarding closed until country and payment eligibility are verified.
5. Add country/currency display support without collecting or moving money.
6. Separately design payment, ledger, refund and payout architecture; wait for provider and legal approval before implementation against production.
7. Run authenticated/anonymous/admin/creator test matrix and deploy only after review and explicit approval.

## Non-negotiable safety gates

- No production schema/data changes as part of this planning document.
- No live checkout, payment capture, creator balance withdrawal or payout.
- No bypass of age, identity, KYC, tax, banking or country restrictions.
- No public claim that all countries are supported until verified.
- No copying third-party products; creators must own or have distribution rights.
