# Moneybag merchant-flow review — KAISALORA

Prepared 2026-12-09 for discussion with Moneybag Business Development.

## Proposed phased model (for Moneybag review, not a legal conclusion)

### Phase 1 — KAISALORA-owned digital products only
- KAISALORA is currently a development project and is not registered/incorporated.
- No independent third-party creators will be allowed to sell or receive proceeds during this first phase.
- No customer payments will be collected until an eligible merchant entity, merchant agreement, settlement account, refund responsibility, and Moneybag approval are in place.
- The legal seller shown on invoices and the entity receiving settlement must be the entity Moneybag approves and that signs the merchant agreement. This is not yet determined.
- Refunds and chargebacks must be handled by the approved merchant entity under Moneybag's written terms.

### Illustrative BDT 1,000 sample order
This is a hypothetical example only; it is not a live transaction or a promise that the proposed arrangement is approved.

| Item | Proposed Phase 1 treatment |
|---|---|
| Customer payment | BDT 1,000 for one KAISALORA-owned digital product |
| Invoice seller | The legally eligible merchant entity approved by Moneybag; not yet selected |
| Settlement recipient | That same approved merchant entity's verified settlement account |
| Third-party creator share | BDT 0 in Phase 1; no external creator proceeds or split settlement |
| KAISALORA platform commission | Not separately charged in Phase 1; product revenue belongs to the approved seller entity, subject to the agreement |
| Refund / chargeback | Managed by the approved seller/merchant entity under Moneybag's written policy |
| Moneybag fees | To be confirmed in the merchant agreement; not assumed in this example |

## Phase 2 — Multi-vendor marketplace (not enabled)
Independent creators may be allowed only after Moneybag confirms in writing an approved model, such as creator-by-creator merchant onboarding with direct settlement, and explains how KAISALORA may lawfully charge a platform fee. Do not assume a single KAISALORA merchant account can collect and later distribute creator proceeds. Moneybag's current public API availability guide does not document public payout, refund, or split-settlement operations.

## Questions for Moneybag
1. Can Phase 1 be reviewed as a single-merchant checkout for KAISALORA-owned products only, with no third-party creator sales or payouts?
2. Which legal entity and authorized adult/guardian arrangement would be eligible to sign the merchant agreement while the founder is under 18?
3. What exact business registration, Trade License, tax, bank, NID/authorized representative, and DBID documents are required for that approved entity?
4. For Phase 2, can each creator be onboarded as a merchant and receive settlement directly, while KAISALORA charges a platform fee? If yes, what approved fee collection model is available?
5. Which party must appear as seller on the invoice and carry refund/chargeback responsibility in each phase?

## Staging and test status
The website is still a development build. A publicly accessible staging URL has not yet been verified for Moneybag review. No real checkout, merchant key, webhook secret, live payment, or production settlement is configured. A BDT 1,000 example above is illustrative only; a sandbox payment can be demonstrated after a sandbox merchant is provisioned and the backend is completed.

## Technical constraints
- Moneybag checkout must be created by KAISALORA's trusted backend using a server-side sandbox key.
- The browser may only follow the exact checkout_url returned by Moneybag.
- A return URL is not proof of payment. Verify transaction state server-side and match order ID, amount, and currency before completing an order.
- Validate webhook signatures over the unmodified raw request body and process event IDs idempotently.
- Do not store merchant keys or webhook secrets in source code, browser code, public settings, or chat.
