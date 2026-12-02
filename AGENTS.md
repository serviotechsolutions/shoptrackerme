# Architecture rules

- Keep responsive presentation in shared UI primitives and scoped layout utilities; preserve page handlers, queries, permissions, routes and document generation because this modernization is UI-only.
- Use semantic CSS tokens for colors and fixed readable type scales, with reduced-motion overrides, to keep themes and accessibility consistent.
- Resolve default POS prices through the shared posPricing helper for product cards, cart additions and voice checkout; inventory costing stays separate so displayed prices and charged unit prices cannot diverge.
- Post checkout, customer assignment, standalone payments and goods receipt approval/reversal through the authenticated database operations; shared client helpers retain retry identifiers so partial writes and duplicate stock posting cannot occur.
- Keep financial tests restricted to the dedicated localhost database with synthetic fixtures, and keep failure-injection triggers outside deployment migrations so live records are never test fixtures.
- Treat movement history as immutable, reverse through compensating entries, and keep unmatched legacy payments separate from confirmed settlement because historical links must not be inferred.