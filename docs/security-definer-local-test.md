# Isolated SECURITY DEFINER SQL test harness

This workflow starts a disposable Supabase local stack on a GitHub-hosted runner. It does not link to a hosted Supabase project and uses only synthetic test records.

## What it verifies

- The proposal SQL applies cleanly to the expected function signatures.
- All six functions have an empty search_path after the proposal.
- anon has no EXECUTE privilege and authenticated retains EXECUTE.
- A non-admin authenticated user is denied admin RPC access.
- NULL arguments and self-demotion are rejected with the expected errors.
- Valid admin role assignment and creator approval still work.

## Important limitations

- The fixture is deliberately minimal and sanitized; it is not a production schema dump.
- The four manual-payment functions are harmless signature placeholders. This test checks that ALTER FUNCTION applies and hardens their search_path; it does not test real payment behavior.
- These SQL contract tests do not replace full application-level authenticated tests, RLS/storage policy tests, or a review against the complete production function bodies.
- No production database, hosted staging project, payment setting, secret, or user data is accessed.
- Passing this workflow is necessary but not sufficient to approve a production migration.

The test environment is created and destroyed within the GitHub Actions job. No Supabase access token, database password, or project reference is configured.
