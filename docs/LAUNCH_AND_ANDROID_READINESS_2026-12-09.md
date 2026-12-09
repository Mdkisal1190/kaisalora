# KAISALORA launch and Android release plan

Checked: 2026-12-09
Purpose: keep website launch work moving while Moneybag merchant approval is pending.

## Website launch gates

### Can be prepared before payment approval
- [ ] Review and merge the schema-compatibility and live-schema UI changes after code review.
- [ ] Enable Supabase leaked-password protection before public signup.
- [ ] Run production-like checks for homepage, Explore, product detail, login, signup, account, admin and download authorization.
- [ ] Confirm privacy policy, terms, refund policy, seller responsibilities and a monitored business support contact with the legally responsible operator.
- [ ] Upload only original/licensed products with accurate descriptions, prices, preview images and downloadable files.
- [ ] Verify private product files cannot be fetched by non-buyers and that completed-order downloads expire as intended.
- [ ] Verify backups, error monitoring, domain, HTTPS, environment variables and deployment rollback procedure.
- [ ] Keep checkout, creator onboarding, payouts and any unavailable features visibly disabled until their backend and policies are complete.

### Moneybag-dependent gates
- [ ] Receive written merchant approval and confirm the permitted business/account structure.
- [ ] Confirm whether Phase 1 is limited to KAISALORA-owned products and whether multi-vendor checkout is permitted.
- [ ] Confirm settlement, refunds, disputes, chargebacks, fees, supported currencies and any payout/split-settlement capability in writing.
- [ ] Add credentials only to server-side secret storage; never commit keys or expose them through NEXT_PUBLIC variables.
- [ ] Implement checkout creation on the trusted server, verify payment server-to-server, validate order ID/amount/currency/status, and make fulfillment idempotent.
- [ ] Verify webhook signatures against the raw request body and deduplicate event IDs.
- [ ] Complete sandbox success, failure, cancellation, replay, duplicate-event and amount-mismatch tests before any live transaction.
- [ ] Enable live checkout only after the merchant account holder/operator approves the production change.

## Android and Play Store plan

### Recommended sequence
1. Launch and stabilize the responsive website first.
2. Measure mobile usability, sign-in, catalogue browsing, purchase and download journeys.
3. Build an Android app shell that provides meaningful native app value (reliable navigation, deep links, safe authentication/session handling, downloads, loading/error/offline states and accessible layouts). Do not ship a thin website wrapper as the only app functionality.
4. Decide the packaging approach after validating the website domain and app architecture (for example, a Trusted Web Activity for a strong PWA, or a native/hybrid app if native features are needed).
5. Prepare app name, icon, screenshots, short/full descriptions, privacy policy URL, Data safety declarations, content rating, testing track and signed release bundle.
6. Publish through an eligible, identity-verified Play developer account whose actual account holder accepts responsibility and whose details are consistent with the business and payment arrangements.

### Android release gates
- [ ] Stable production HTTPS domain and working web app.
- [ ] App-specific icon assets and store screenshots.
- [ ] PWA manifest/service worker and installability checks if using Trusted Web Activity.
- [ ] Verified deep links and return navigation from external payment flows.
- [ ] Authentication, account deletion/data handling and privacy disclosures reviewed.
- [ ] Test on multiple Android screen sizes and network conditions.
- [ ] Play Console account eligibility, identity verification, current testing requirements and policy declarations confirmed by the actual account holder.
- [ ] Internal/closed testing completed; production rollout staged and monitored.

## Current known blockers (do not bypass)
- Live product catalogue is empty; product owners must supply and approve real product content/files.
- Supabase leaked-password protection is disabled and must be enabled before public signup.
- Moneybag merchant approval and the permitted funds-flow model are pending.
- Creator approval, creator earnings and payout schema/workflows are not present in the live database. Keep multi-vendor selling disabled until designed, reviewed and approved.
- Public business support contact and final commercial/legal policy review must be supplied by the legally responsible operator.
- Do not use another person's identity as a nominee or misrepresent ownership. An adult account holder must genuinely authorize and accept the responsibilities attached to that account.

## Release rule
A green CI build is necessary but does not prove production readiness. No production deployment, live payment activation, or production database policy/schema change is authorized by this document. Each requires a separate review and explicit approval.
