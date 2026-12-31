# Nextbase Store

This beta starter pairs a Next.js storefront with a CMS dashboard. It uses MongoDB, a commerce plugin and Stripe test payments. Review [the application configuration](src/nextbase.config.ts) and [plugin options](src/plugins/index.ts) before connecting any services.

## Quick start

1. From a standalone copy, run `pnpm install`. Copy [.env.example](.env.example) to `.env`.
2. Point `DATABASE_URL` at a development MongoDB database. Replace the example `NEXTBASE_SECRET` and `PREVIEW_SECRET` values with distinct private values. Set the server URLs to the local origin.
3. Set `SITE_NAME` for the storefront and `COMPANY_NAME` for the footer. Configure [Stripe test mode](#stripe) before attempting checkout.
4. Start `pnpm dev` and open `/admin` to create the first administrator. Use a separate browser profile to check customer and guest views.

### Seed

On an empty development store, set `NEXTBASE_ENABLE_SEED=true` and restart. Sign in as an administrator and run setup once. It creates sample products, pages and orders. The sample customer has a random password. Create a separate customer to test signing in.

Production and disabled requests return 404. Non-admin requests return 403. Existing store data or navigation returns 409 before setup writes. Avoid concurrent requests. Inspect partial writes after any failure. Disable the flag after setup.

## Catalog and publishing

- Review [collection definitions](src/collections) and plugin options together. The plugin adds commerce records including products, variants, carts, transactions and orders.
- Add media and prices, then check each size and color combination in the shop. Match the enabled currencies to your payment account.
- Edit pages with layout blocks and rich text. Check draft preview in the editor and verify that unpublished pages stay private in a signed-out session. Check metadata and links after publishing.
- Review [access rules](src/access) for administrators, customers and guests before changing permissions. Test that a second customer cannot access another customer's addresses or orders.

## Stripe

Follow the [local test checkout guide](public/stripe-setup.txt). Keep server and webhook secrets private. Use a test order to check the payment, transaction and order records. Verify that a failed payment does not produce a completed order.

For guests, check `/find-order` with the order ID and email address. Configure an email adapter before relying on email delivery. Treat order access links as private. Test that incorrect details do not disclose an order.

## Tests and deployment

Run `pnpm test:int` and `pnpm test:e2e` against a disposable database, or run `pnpm test` for both. Use `pnpm build` and `pnpm start` for a production rehearsal.

Provide persistent upload storage, private application secrets and separate database credentials for each environment. Validate webhook delivery, guest order retrieval, signed-out page caching and scheduled job execution before accepting payments. If changing database adapters, plan and rehearse a data migration before deployment.
