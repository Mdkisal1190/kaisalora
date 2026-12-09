# KAISALORA marketplace readiness

Checked: 2026-12-09
Scope: application routes in the current marketplace review branches and the connected Supabase schema.

## Live database snapshot

- The connected Supabase project is active.
- The live products table currently has no product rows, so there are no published listings or cover images to verify yet.
- The live site_settings table currently contains a single homepage key with JSON settings.
- Both kaisalvora-media and kaisalvora-products buckets are private. The media bucket has a SELECT policy for public product media; product files remain protected by buyer/order access rules.
- The Security Advisor reports one warning: leaked-password protection is disabled. Enable it in Supabase Auth security settings before opening public account registration. This was not changed in this pass.
- The Performance Advisor reports five currently unused indexes at INFO level. No indexes were removed; usage should be reviewed again after real traffic exists.

## Available now

- Public homepage and product catalogue browsing.
- Explore search and price sorting.
- Product detail pages for published products.
- Customer authentication and account dashboard.
- Order history and secure, time-limited downloads for orders that are already marked completed.
- Admin product moderation and basic catalogue controls, subject to the live database policies.

## Gated until their backend is ready

- Paid checkout: disabled. Moneybag is the selected gateway, but merchant approval, the seller/settlement model and the server-side payment foundation are not complete.
- Free claims: disabled until a schema-aligned, server-side claim flow exists.
- Creator registration and uploads: disabled because the live database does not yet contain the required creator approval, earnings and payout model.
- Private messaging: disabled because the required conversation and message tables/policies are absent.
- Admin site-settings editing: disabled because the live site_settings table uses a key/value JSON format, while the old editor expects a legacy singleton-row format.
- Manual wallet payment review: disabled because its submission table and secure review RPC are absent.

## Storage and product media

- Product cover paths use products.cover_image_path.
- Cover media is stored in the private kaisalvora-media bucket. The bucket has an anonymous SELECT policy for media objects, so the server can create time-limited signed URLs for published product covers.
- Product files remain in the private kaisalvora-products bucket. Buyer access must continue to depend on an authenticated buyer's completed order; never use a public URL for paid files.

## Important safeguards

- Never mark an order completed from a browser redirect or client-supplied status.
- Never accept a browser-supplied price, currency, owner, or order total as authoritative.
- Do not enable creator payouts or marketplace split settlement without written provider approval and a legally reviewed funds-flow model.
- Do not weaken the existing profile role-escalation guard or Storage RLS policies.
- Do not store payment credentials in source code, public settings, or client-side environment variables.
- Public personal contact details were removed from the draft Contact/Privacy pages. Publish a dedicated business support channel only after the legally responsible operator has set it up.
- No production database changes, payment credentials, live payments, or deployment were made in this readiness pass.

## Next non-payment work

1. Complete the current build and dependency checks.
2. Add owner-approved digital products; the live catalogue is currently empty.
3. Verify homepage, Explore, and product-detail cover images after product media is uploaded.
4. Review the admin settings UI against the actual key/value settings format before enabling edits.
5. Complete policy and public business-contact review with the legally responsible operator before a public commercial launch.
6. Add automated tests for auth redirects, product visibility, and download access before opening creator registration.
