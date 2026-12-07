# ShopTracker responsive interface

- [x] Improve shared layout, controls, dialogs, tables and notifications.
- [x] Adapt dashboard, POS, sales, reports and promotion layouts.
- [x] Adapt supplier, GRN, payment, customer and WhatsApp layouts.
- [x] Complete signed-in layout verification across device sizes, profile pages, long forms and navigation after correcting audit findings — 105 page/viewport checks showed no body overflow; real customer/supplier profiles, six dialogs, mobile navigation, real-product cart addition, chat viewing, sidebar and dark theme checked with no runtime errors. No transactions submitted or business operations changed.

# Phase 1 financial and inventory integrity

- [x] Inspect live schema and affected checkout, accounts, GRN and reversal paths.
- [x] Add atomic, authenticated, idempotent checkout and customer assignment.
- [x] Add atomic GRN approval and safe audited reversal; preserve historical records.
- [x] Integrate existing screens and refresh dependent data without redesign.
- [x] Execute isolated rollback, linkage, costing and concurrency tests — final fresh replay: 61 database tests and 11 helper tests passed, 0 failed.
- [x] Deliver verification and read-only historical reconciliation reports in Files.
- [ ] Historical corrections — blocked on original documentary evidence and explicit owner approval; no historical records changed.
- [ ] Published-app acceptance and physical voice checkout — await owner-authorized prospective transactions, deployment and device microphone/receipt-delivery checks; not claimed as verified.

# Phase 1.1 critical remediation

- [ ] Audit live authorization, financial posting, returns, settlements and retry persistence.
- [ ] Close confirmed server-side privilege, tenant, payment, pricing and inventory bypasses without changing records.
- [ ] Add transactional, auditable refunds, returns, settlements and owner-approved stock adjustments.
- [ ] Persist recoverable payment and GRN requests across navigation and reload.
- [ ] Add and run isolated regression tests; verify preview and security checks.
- [ ] Deliver concise results and remaining blockers; do not proceed to Phase 2 or reconcile history.