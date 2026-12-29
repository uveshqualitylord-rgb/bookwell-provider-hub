# BookNest migration
- [x] Rebuild the marketplace routes and customer, provider, and admin screens with protected role access.
- [x] Migrate the schema, authorization, bookings, promos, refunds, messaging, and service-image storage setup to Lovable Cloud without demo rows.
- [x] Preserve Stripe checkout/refund behavior and managed sign-in without copying source secrets.
- [x] Verify public pages, category filters, signup, protected redirects, metadata, build, and focused tests.
- [ ] Obtain separate approval to remove Lovable Cloud; removal permanently deletes its database, backups, accounts, storage files, and deployed functions.
- [ ] Reconfigure BookNest to use the original database project through supported connection settings.
- [ ] Verify sign-in, existing records, role access, and any source-hosted service photos after reconnecting.
- [ ] Verify signed-in booking/refund journeys and live Stripe checkout after the data and Stripe key are available.
- [ ] Complete and verify the source-database cutover without deleting or overwriting existing records.
