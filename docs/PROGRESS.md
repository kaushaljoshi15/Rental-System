# RentKart implementation checkpoints

Local implementation started on 23 December 2026. Local verification continued on 30 December 2026. No live migration or deployment. Review the working tree before release.

| Phase | Local changes |
| --- | --- |
| 1. Access and privacy | Session and role checks, resource ownership, fewer customer fields in client responses, private vendor documents, on-demand admin review and audit logs. |
| 2. Schema | Two forward migrations cover missing marketplace models, payment uniqueness, one open cart per customer, one active job per driver, verification attempts, support, documents and seller replies. |
| 3. Booking | Server quotes, inventory reservations, payment capture checks, wallet and refund records, delivery codes and explicit cash collection. |
| 4. Design | Light storefront, teal actions, system fonts, focus and motion styles. Seasonal panels follow the Indian calendar windows below. |
| 5. Storefront | Inventory-based featured rentals, compact mobile navigation, filters, verified ratings and wishlist actions. |
| 6. Product | Listing photos, prices based on dates and duration, deposit estimates, verified reviews and seller replies. |
| 7. Customer | Cart quantities and ownership, checkout totals, available payment methods, account controls and support requests. |
| 8. Operations | Mobile admin navigation, searchable user directory, paid-booking totals, support inbox, listing persistence, seller verification, calendar, reporting and driver handover. Removed simulated chat, staff invites, API keys and fake balance displays. |
| 9. Quality | Resolved TypeScript and ESLint findings, reduced redundant storefront content and removed unnecessary client handlers. |
| 10. Verification | Local PostgreSQL, test suite, production build and headless browser checks with synthetic accounts. See below. |

## Verification

- The four migrations ran on an isolated local PostgreSQL 16 instance. The first three ran on a fresh database, then the review migration ran with synthetic records in place.
- TypeScript passed. ESLint reported zero errors and zero warnings across 222 files. Vitest passed 31 tests in nine files with the database integration suite enabled.
- The database tests use mock authentication and a mock payment provider. They cover cart ownership, availability, duplicate submissions, stale quotes, settlement, cancellations, vendor replies, private verification access and deposit refunds. Ordinary test runs skip the integration suite unless RENTKART_TEST_DB is yes and DATABASE_URL uses the loopback address 127.0.0.1 and username rental_test. Only use a disposable database. Test records persist.
- Headless Chrome uses synthetic sign-ins and blocked external resources. These smoke checks cover selected routes, page errors, role redirects and document width. They do not validate external images, email or SMS delivery, real payment settlement or physical GPS devices.

## 29 December verification

The previous Windows engine lock cleared. Prisma generated successfully and its generated schema matched the working tree. Prisma reported all four migrations current on the isolated database. The production Webpack build generated all 42 pages. Run TypeScript after the build finishes to avoid a race with Next.js regenerating its route types.

Chrome confirmed that the directory fits 320, 390 and 1280 pixel viewports. The earlier 390 pixel check measured a 765 pixel document. Long addresses now wrap within each row, and an unmatched search displayed the empty state. Guest and customer visits to the admin dashboard redirected to sign-in and home respectively. Synthetic admin, vendor, customer and driver sign-ins succeeded. No uncaught page exceptions or width failures occurred on the sampled routes.

The local browser checks covered storefront widths of 320, 390, 768 and 1280 pixels with synthetic images. It checked the light background with a saved dark theme, menu hit testing, automatic rotation, pause, next and reduced motion. The four vendor pages passed after fixing the theme icon hydration mismatch. Chrome simulated a denied location permission and two movements on an assigned test job. The dashboard reported a successful update and Chrome recorded two local GPS requests.

The temporary web server and PostgreSQL test instance were stopped. The ignored .local-checks directory holds local test data and artifacts. Keep it, environment files, caches and archives out of shared packages.

## Storefront and integration update

- The storefront keeps a light background even if the vendor has saved dark mode. The header menus sit above the category row. The first section rotates through available rentals with distinct photos every 5.5 seconds. A visitor can swipe, use the controls or pause. Reduced motion starts paused. Failed promotions drop out and catalog cards try the listing gallery before showing an unavailable photo.
- Only the default homepage mixes categories. Filtered and sorted pages retain the search ranking. Catalog photos and prices come from approved listings.
- New Razorpay checkouts store a server-side snapshot and an opaque receipt. Configure a separate RAZORPAY_WEBHOOK_SECRET and route payment.captured, order.paid, refund.processed and refund.failed to /api/payments/razorpay. The endpoint checks the signature and verifies new payment and refund details through the provider. Browser confirmations and callbacks share one settlement path. A stale capture returns HTTP 202 after creating a payment review entry. Admin support shows payment reviews and pending or failed refunds. This depends on webhook delivery. There is no background polling of missed events.
- Account messages use a configured Resend sender or SMTP. Seller codes require SMTP for email and Twilio for SMS. Synthetic tests cover normalized destinations, resend cooldown, provider rejection and email content. Delivery requests use local coordinates for ETA and require an active assignment. Tests cover invalid positions, ownership and cancellation.
- No provider credentials, external photos, real GPS readings, actual recipients or live charges are needed for these local checks. Real gateway, carrier, mailbox and device behavior still need verification in a separate test environment when available.

## Seasonal storefront

- The homepage and category directory show the current season and any active festival in separate sections. In India time, winter runs November through February, summer March through June, and monsoon July through October. The scheduled festival windows are September 1 to October 15 for Navratri, October 16 to November 15 for Diwali, December 1 to 25 for Christmas and December 26 to January 15 for Uttarayan. Uttarayan leads in January. These are merchandising windows. Review them annually for festivals with moving dates. NEXT_PUBLIC_SEASONAL_THEME can pin a campaign at build time using winter, summer, monsoon, christmas, uttarayan, diwali or navratri. Sections without matching stock and valid photo sources are omitted.
- Collection links use the collection query parameter. Sorting, price and rating filters operate on the chosen collection. Daily budget shortcuts count in-stock items. The category calculator uses a selected listing and the same weekend rate calculation as checkout. The estimate excludes delivery, taxes, discounts and deposits. The previous fixed examples and coupon codes were removed.
- Product suggestions use the category, price and related product groups. Home, account and wishlist suggestions consider recent views and saved listings. Suggested for you excludes known items and unavailable stock. Recently viewed remains a separate section. The browser can clear recent history and the customer logout buttons clear the stored activity. Only public catalog fields enter the shared display cache.
- Artwork and transitions are local. Reduced motion disables the animated scenes. Check real image crops and category assignments against the merchant catalog before release.

## Storefront search and design

- The storefront uses the navy and gold of the RentKart wordmark. Shared control colors live in the --rk-* variables in globals.css. The price filter, rental, sign-in and checkout actions share a navy treatment. Menu icons follow the label color, with warm gold for expanded and pressed states. Category tints follow the product group even if the navigation is reordered. The account and more menus sit above the categories. Chrome touch emulation confirmed the Account icon and text match, the menu closes on a second tap, and the highlight clears. The price filter applied the requested maximum and its Go button shared the Rent Now gradient. The microphone dialog has a language choice, listening indicator, stop control and editable transcript.
- Typed and spoken searches share word matching and ranking. English, Gujarati and Hindi aliases cover common rental terms. Autocomplete uses a short-lived browser cache of public listing information. Submitted terms appear in the page URL. Exact speech transcription depends on browser, language and device. On-device speech is preferred. The optional browser service requires a separate click and may send audio to its provider.
- Photo search compares local pixels with available catalog thumbnails. It scores colour distribution and contrast patterns with a centre crop, starting with up to 60 distinct photos. The visitor can expand the comparison. The selected image remains in the browser. Visual similarity cannot establish a product model or guarantee an object match. Unavailable photos are skipped.
- Local Chrome checks used a simulated speech engine, generated catalog images and test accounts. They covered the language dialog, review and submission of a spoken query, opt-in for the browser speech service, invalid file handling, visual matching with a misleading filename, autocomplete, all seven themed collection routes, a seven-day estimate, separate winter and Uttarayan panels, rental suggestions and clearing recent views. Verify recognition with real devices and representative images before release.

## 30 December terminal checks

- The search bar and dialog import the same search.module.css. A fresh Next development server compiled both. Headless Chrome checked the search field and dialog styles, mobile search and the product gallery on loopback.
- Next now uses src/proxy.ts for the existing request checks. An ordinary home request returned 200 and the blocked test user agent returned 403. Prisma reuses its client and a single one-time shutdown hook across module reloads. The regression test imports the module 13 times.
- Seven old Unsplash photo paths that had returned 404 are excluded from product display. The catalog and product pages resolve the first usable gallery image before sending the product to the browser. The disposable test record had a retired primary URL and a local gallery image. The home and product responses both omitted that retired URL. No production database updates or reseeding were performed.
- The website JSON-LD now renders in the body so a browser-side script inserted into the head no longer changes its hydration order. In the test catalog, one SVG appears both above and below the fold. Chrome measured eager loading for the visible seasonal image, although Next development mode can still flag a lazy copy of that URL. External image availability was not tested.

## 30 December mobile storefront

- Below 768 px the shop header reserves the same height while loading and after the search field mounts. It stays at the viewport top. The categories screen locks scrolling only while visible. The mobile footer and categories leave room for the navigation and the device bottom inset. The Next development badge is disabled to keep it off Home.
- The mobile navigation has Home, Saved, Browse, Cart and Account. The central Browse button opens the category directory. Home returns to the top. The mobile account header includes support so its launcher does not cover settings.
- The rental grid keeps category, title, daily price and the date action together. Filter and sort stay below the header. The price form accepts the Apply Filters button. Date selection uses a separate sheet with a draft, a one-day option and a return date. Confirming updates the card. Rent now still uses the existing cart action.
- Local Chrome emulation used an isolated database, synthetic products and local test images. At 320, 390 and 430 px the header stayed at the top after reload. At 390 px the checks included reloading a scrolled catalog, confirming a three-day date range across a month boundary, applying a price limit, sorting and returning from categories. Also checked loading additional products, reaching the final categories link, switching account tabs and the layouts at 768 and 1280 px. Repeat on physical iOS and Android devices with keyboard, browser controls and safe areas before release.
- The local customer test opened and closed support from the account header. TypeScript passed, ESLint reported zero errors or warnings across 223 files, all 31 tests passed and the isolated production build completed. The test configuration bypassed QStash. The temporary database server was stopped and the isolated build removed.

## RentKart PWA

- The installable web app uses the existing site and server. The manifest starts at the home page and includes shortcuts for categories, saved rentals and orders. The normal sign-in checks apply. The browser controls installation and may offer a shortcut instead.
- On a phone, use the download icon or Install in the header. The same action is in the mobile account settings and desktop More menu. On iPhone, open the site in Safari, tap Share, select Add to Home Screen, enable Open as Web App if shown, then tap Add.
- Deploy the production build on HTTPS at the site root. The worker registers in production only. Keep /sw.js, /manifest.webmanifest, /offline.html and the launcher icons accessible without login. Check that the host revalidates the worker. Change the offline cache version in public/sw.js when the offline document changes.
- After one successful online visit and worker activation, a failed document navigation can show a reconnect screen. The worker only stores the public offline document. Catalog data, sign-in, availability, payments and bookings need a connection. Failed writes are never queued or retried by the worker. Existing notifications continue to use foreground polling and permissions. Background push subscriptions are not configured.
- Local checks used an isolated production build, synthetic data and Chrome. All 35 tests passed. Chrome reported no installability errors. Verified install controls at 320, 390 and 1280 px, simulated dismissal, iOS instructions and standalone mode, and tested offline navigation followed by returning to the original product. The worker cache held only /offline.html. If connectivity drops after the document arrives, an incomplete JavaScript download can still require a reload.
- After deployment, repeat installation and relaunch on physical Android and iOS devices. Verify the installed origin, shortcuts, safe areas, sign-in redirects and payment return flow with test accounts before promoting the app.

## Before release

1. Compare the target database and migration history, especially after any previous db push. Check for duplicate open carts, duplicate gateway references and overlapping active driver jobs. Reconcile existing objects before deploying the forward migrations. Back up the target database and rehearse the upgrade in staging. Never reset a populated database.
2. Generate the Prisma client and rebuild for the intended environment. Do not publish the isolated test build.
3. Configure MASTER_ADMIN_EMAIL for an existing administrator if admin creation is required. Driver accounts require provisioning. Keep real credentials and identity documents out of source control. Review database encryption, backups, retention and access logs before collecting real identity documents. The application stores the uploaded document bytes in PostgreSQL.
4. Verify the pricing and operating choices. Rental dates use the Indian calendar with a 366-day maximum. Weekend rates increase by 20 percent. With no configured deposit the quote falls back to 10 percent of the discounted rent. Cash and wallet deposit returns credit the customer wallet. Without delivery coordinates, cash pickup requires manual administrator confirmation. Identity uploads accept PDF, PNG or JPEG up to 750 KB.
5. Test payment capture, Route transfers, partial refunds and callbacks with the provider in staging. A captured payment followed by a reservation conflict or an ambiguous refund needs reconciliation. Do not ask the customer to pay again until the gateway record is checked. Enable the signed webhook described above and monitor delivery failures. Older checkout sessions without a stored checkout record require manual review.
6. Configure and test email, SMS, sign-in providers and maps separately. External semantic search requires ENABLE_EXTERNAL_SEARCH=true. Seasonal collections follow the campaign schedule above unless an override is set. Review providers and privacy settings before enabling them. Existing browser storage from earlier versions may still contain legacy demo entries.
7. Review remaining framework warnings for edge static generation and stale browser compatibility data. Repeat browser checks with production-like imagery and devices. No exhaustive accessibility, load or independent security assessment was performed.

The local working tree and this file are the recovery point for further work. No automatic continuation after a service limit is configured.
