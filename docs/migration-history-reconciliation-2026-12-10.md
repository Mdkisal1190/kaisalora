# KAISALORA migration history reconciliation — 2026-12-10

## Scope and safety

Read-only comparison of the hosted Supabase migration ledger with the SQL migration filenames currently tracked on GitHub `main`. No SQL was applied, replayed, deleted, renamed, or changed in the database. This document is a reconciliation record, not proof that the current repository can recreate the hosted database.

## Verified counts

- Hosted Supabase migration ledger: **29 applied records**.
- GitHub `main` `supabase/migrations`: **16 tracked SQL files**.
- Migration names present in both sets: **13**.
- Hosted applied names with no matching SQL file on `main`: **16**.
- SQL files on `main` with no matching applied name in the hosted ledger: **3**.
- Of the 13 shared names, **10 have different version timestamps** between the hosted ledger and repository filenames; only 3 match exactly.

## Hosted Supabase ledger (29)

| Version | Name |
|---|---|
| 20261203130312 | verified_payment_foundation |
| 20261203130427 | secure_pending_payment_orders |
| 20261203161103 | restrict_trigger_function_execution_and_index_webhooks |
| 20261203162434 | optimize_rls_auth_initplans |
| 20261203162457 | split_category_admin_rls_policies |
| 20261203162633 | harden_security_definer_search_paths |
| 20261203162651 | restrict_anonymous_security_definer_helpers |
| 20261203174612 | grant_public_read_for_approved_creator_profiles |
| 20261203174633 | allow_creators_to_edit_public_profile_fields |
| 20261204044002 | protect_privileged_profile_and_creator_fields |
| 20261204063542 | revoke_public_execute_on_guard_trigger_functions |
| 20261204064250 | creator_earnings_commission_and_payout_records |
| 20261204064307 | creator_earnings_pending_review_and_stats_fix |
| 20261204064328 | lock_commission_settings_to_server |
| 20261204110217 | creator_profile_details |
| 20261204111158 | creator_customer_messaging |
| 20261204111332 | restrict_message_read_receipt_updates |
| 20261204111406 | allow_safe_conversation_timestamp_updates |
| 20261204111531 | admin_message_report_moderation_access |
| 20261204112703 | private_message_attachments |
| 20261204112714 | validate_message_attachment_metadata |
| 20261204124327 | fix_admin_reported_messages_policy |
| 20261204124504 | limit_message_updates_to_read_receipts |
| 20261204124518 | restrict_message_update_columns |
| 20261204155427 | restrict_message_report_table_privileges |
| 20261204164150 | manual_bkash_payment_review |
| 20261204165607 | admin_site_settings |
| 20261204171859 | expand_admin_site_controls |
| 20261204173445 | add_nagad_manual_payment |

## Repository SQL files on GitHub main (16)

- 20261201000000_kaisalora_marketplace.sql
- 20261203000100_admin_free_product_qa_claim.sql
- 20261203000200_verified_payment_foundation.sql
- 20261203000300_secure_pending_payment_orders.sql
- 20261203000400_restrict_trigger_function_execution_and_index_webhooks.sql
- 20261203000500_optimize_rls_auth_initplans.sql
- 20261203000600_split_category_admin_rls_policies.sql
- 20261203000700_harden_security_definer_search_paths.sql
- 20261203000800_restrict_anonymous_security_definer_helpers.sql
- 20261203174612_grant_public_read_for_approved_creator_profiles.sql
- 20261203174633_allow_creators_to_edit_public_profile_fields.sql
- 20261204000100_manual_bkash_payment_review.sql
- 20261204165607_admin_site_settings.sql
- 20261204190000_expand_admin_site_controls.sql
- 20261204200000_add_nagad_manual_payment.sql
- 20261205000000_disable_public_creator_applications.sql

## Applied in Supabase but missing by name from repository main (16)

- protect_privileged_profile_and_creator_fields
- revoke_public_execute_on_guard_trigger_functions
- creator_earnings_commission_and_payout_records
- creator_earnings_pending_review_and_stats_fix
- lock_commission_settings_to_server
- creator_profile_details
- creator_customer_messaging
- restrict_message_read_receipt_updates
- allow_safe_conversation_timestamp_updates
- admin_message_report_moderation_access
- private_message_attachments
- validate_message_attachment_metadata
- fix_admin_reported_messages_policy
- limit_message_updates_to_read_receipts
- restrict_message_update_columns
- restrict_message_report_table_privileges

## Repository files with no matching applied name in the hosted ledger (3)

- 20261201000000_kaisalora_marketplace.sql
- 20261203000100_admin_free_product_qa_claim.sql
- 20261205000000_disable_public_creator_applications.sql

## Version timestamp drift among shared names

The following names exist in both places but use different version timestamps:

| Name | Repository version | Hosted version |
|---|---:|---:|
| verified_payment_foundation | 20261203000200 | 20261203130312 |
| secure_pending_payment_orders | 20261203000300 | 20261203130427 |
| restrict_trigger_function_execution_and_index_webhooks | 20261203000400 | 20261203161103 |
| optimize_rls_auth_initplans | 20261203000500 | 20261203162434 |
| split_category_admin_rls_policies | 20261203000600 | 20261203162457 |
| harden_security_definer_search_paths | 20261203000700 | 20261203162633 |
| restrict_anonymous_security_definer_helpers | 20261203000800 | 20261203162651 |
| manual_bkash_payment_review | 20261204000100 | 20261204164150 |
| expand_admin_site_controls | 20261204190000 | 20261204171859 |
| add_nagad_manual_payment | 20261204200000 | 20261204173445 |

## Required next steps — do not replay blindly

1. Recover the exact SQL source for every hosted-only applied migration from Git history, deployment artifacts, backups, or the original migration author.
2. Determine whether the three repository-only migrations were intentionally never applied, superseded, or applied under another migration identity. In particular, inspect the base schema and creator-application change before drawing conclusions.
3. Compare SQL contents and object effects, not just migration names. A name match with a version mismatch is not sufficient proof of equivalence.
4. Restore canonical migration history to a dedicated reviewed branch only after exact source recovery. Do not fabricate SQL from the live schema and do not mark migrations as applied just to silence drift.
5. Run a clean disposable-database replay and schema comparison before proposing any production reconciliation.

## Current conclusion

The hosted database and GitHub main migration history are materially out of sync. This is a repository reproducibility and auditability issue. It does **not**, by itself, prove that live tables or messaging are broken. Keep production DDL changes paused until the source history is recovered and reconciled.


## Additional recovery search completed

Inspected repository branch trees for the known schema/security work branches and the archived manual-SQL branches:

- `buyer-schema-compatibility`
- `security/definer-hardening-review`
- `manual-sql-after-part1`
- `manual-sql-parts`
- `manual-sql-parts-small`
- `manual-sql-safe-parts`
- `agent-and-auth-wiring-for-kaisalora-7ce7`

The known security/schema branches contain the same 16-file migration directory as `main`; they do not contain the 16 hosted-only migration source files. The manual-SQL branches contain split base-install SQL parts, not source files identifiable as the hosted-only applied migrations. A public commit-history lookup by the exact missing migration file paths returned no commits. This search is limited to the branches and repository history inspected; it does not prove that no copy exists in any external backup, local checkout, Supabase CLI cache, or prior deployment artifact.

One related creator-profile UI commit was found in Git history, but it does not contain the missing database migration SQL and is not a substitute for it.

**Recovery status:** no exact source recovered yet. Do not synthesize or replay these migrations from the live schema. Continue searching external backups/deployment artifacts or obtain the original SQL from the person/process that applied them.


## 2026-12-12 additional branch recovery scan

A further read-only check inspected the migration directories on `fix/live-supabase-schema-alignment`, `schema-audit-buyer-creator-admin`, `test/security-definer-local-supabase`, and `security/definer-hardening-review`. Each contains the same 16 tracked migration files as `main`; none supplied the missing hosted-only migration SQL. The archived manual-SQL branches likewise contain only split base-install SQL parts. This adds confidence that the exact SQL is not present on the inspected Git branches, but does not rule out external backups, deployment artifacts, local copies, or Supabase CLI history.

**Current safe action:** keep production DDL paused. Do not fabricate the missing SQL, mark migrations as applied, or replay timestamp-shifted files based only on names. The draft messaging changes remain isolated on the feature branch.
