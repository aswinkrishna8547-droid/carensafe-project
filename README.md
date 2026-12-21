# CareNSafe Storefront

CareNSafe is a responsive React storefront backed by an Express API, MongoDB, and Razorpay. The API owns catalogue prices, customer sessions, orders, payment verification, fulfillment updates, and verified-purchase reviews.

## Run locally

Use Node.js 26.x and a MongoDB database (local or Atlas).

1. Copy `.env.example` to `.env`.
2. Set `MONGO_URI`, a random `JWT_SECRET` of at least 32 characters, and an `ADMIN_API_KEY`.
3. Use Razorpay **test-mode** credentials for development; set a separate `RAZORPAY_WEBHOOK_SECRET`.
4. Start both the Express API and Vite frontend:

```sh
npm install
npm run dev
```

Open `http://localhost:5173`. Vite proxies `/api` requests to the Express API on port `3001`.

Build and run the production server:

```sh
npm run build
npm start
```

The Express server serves the built application and API on port `3001` by default. Set `PORT` to change it. Production startup requires `MONGO_URI`, `JWT_SECRET`, `APP_ORIGIN`, `ADMIN_API_KEY`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, and `RAZORPAY_WEBHOOK_SECRET`.

Never commit `.env` or paste secret values into source files. `.env.example` contains placeholders only. The Razorpay key secret shared during development must be revoked and replaced before payment testing.

## Deploy to Vercel

Vercel deploys one serverless API function from `api/index.js`. The rewrite in `vercel.json` sends all `/api/*` requests through that function, which restores the original endpoint path and forwards it to Express via `server/vercelHandler.js`. Deploy the repository with Vercel's Vite framework preset and add these environment variables in the Vercel project settings for each deployment environment:

- `MONGO_URI`
- `JWT_SECRET` (at least 32 characters)
- `APP_ORIGIN` (comma-separated exact storefront origins, such as `https://your-project.vercel.app,https://essencewyd.com,https://www.essencewyd.com`; include preview origins if you use them)
- `ADMIN_API_KEY`
- `RAZORPAY_KEY_ID`
- `RAZORPAY_KEY_SECRET`
- `RAZORPAY_WEBHOOK_SECRET`

Redeploy after adding or changing environment variables. Verify the deployment at `/api/health` and `/api/products`. Configure the Razorpay webhook to call `https://your-project.vercel.app/api/payments/webhook`. Keep credentials in Vercel's environment settings, not in source control or chat.

To use `essencewyd.com`, add both `essencewyd.com` and `www.essencewyd.com` under the Vercel project's **Settings → Domains**, then configure the DNS records Vercel displays at the domain's DNS provider. Set `APP_ORIGIN` to include the exact storefront origins you serve (including `https://www.essencewyd.com`) alongside any existing storefront origins, then redeploy. Also add the production website URL(s) to the allowed website origins in your Razorpay account settings; API CORS configuration does not replace Razorpay's own origin allowlist.

## Routes

- `/` — home page
- `/value-packs`, `/single-packs`, `/family-pack` — catalogue and Custom Value Pack pages (`/family-pack` remains as a legacy URL)
- `/products/:productId` and `/products/:productId/reviews` — product details and approved reviews/review submission
- `/cart`, `/checkout`, `/login` — cart, authenticated checkout, and account access
- `/orders` and `/orders/:orderNumber` — order history and shipment tracking
- `/about`, `/why`, `/faqs`, `/contact`, `/privacy-policy`, `/terms-and-conditions` — informational pages; privacy and terms are draft copy requiring review before publication
- `/admin` — staff fulfillment and review moderation dashboard

Navigation uses browser history, so direct links, Back, and Forward work. The server falls back to the React app for page routes.

## Catalogue

The shared catalogue in `src/catalog.js` seeds MongoDB with the initial product records. MongoDB is authoritative for storefront product reads and checkout prices after the records have been seeded. The catalogue currently contains three 10-pad Single Packs, three 40-pad Value Packs, and one 40-pad Custom Value Pack, with prices and product details defined in the source catalogue.

Custom Value Pack distribution must total exactly 40 pads, use increments of 10, and include at least two sizes.

## Commerce and operations

- Sign-up/login use bcrypt password hashes and an HTTP-only, same-site session cookie. Login attempts are rate-limited.
- Cart contents remain in browser storage, but the server re-reads product prices and calculates shipping/totals before creating a Razorpay order.
- Checkout can use a third-party Indian PIN lookup service to prefill city, district, and state. The lookup sends the entered PIN code to `api.postalpincode.in`; customers can edit the returned address details.
- Product material wording avoids cotton-composition claims until confirmed by the manufacturer.
- Razorpay payment is marked paid only after the backend validates the checkout signature and confirms a captured payment for the expected amount and currency. Configure the webhook URL as `/api/payments/webhook` and use the matching webhook secret.
- After payment, the staff dashboard can move an order through processing, shipped, out for delivery, and delivered; shipment updates and HTTPS tracking details are saved to MongoDB.
- Reviews can be submitted only by the signed-in owner of an order containing that product after payment and delivery. Reviews remain pending until an administrator approves them; approved ratings update product averages.
- The admin dashboard sends `ADMIN_API_KEY` with staff requests. Use a long random key, restrict dashboard access at the hosting/network layer, and rotate this key if exposed.

The initial shipping workflow is staff-managed: it does not call a carrier API or automatically create shipping labels. Contact and newsletter panels are informational only.

## API overview

- `GET /api/health`, `GET /api/products`
- `POST /api/auth/signup`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`
- `GET/POST /api/account/addresses`
- `POST /api/payments/orders`, `POST /api/payments/verify`, `POST /api/payments/webhook`
- `GET /api/orders`, `GET /api/orders/:orderNumber`
- `GET/POST /api/products/:productId/reviews`
- `GET /api/admin/orders`, `PATCH /api/admin/orders/:orderNumber/fulfillment`
- `GET /api/admin/reviews`, `PATCH /api/admin/reviews/:reviewId`
- `POST /api/cart/family/validate`

Admin API calls require the `X-Admin-Key` header. Customer routes use the HTTP-only session cookie.

## Project structure

- `src/App.jsx`, `src/pages.jsx` — routed storefront pages and customer workflows
- `src/catalog.js` — shared initial product catalogue
- `src/api.js` — credentialed API client
- `src/styles.css` — responsive layout, fluid typography, and image presentation
- `server.js` — Express API, authentication, payment, fulfillment, and moderation routes
- `server/models.js` — MongoDB schemas and catalogue seeding
- `server/domain.js` — shared validation and signature utilities
- `public/` — logo, hero, and product images
- `test/` — domain and API integration tests

## Validation

```sh
npm test
npm run build
```

API integration tests use a temporary in-memory MongoDB instance and a fake payment gateway; they do not contact Razorpay or charge a card. Live payments require rotated test/live credentials and a publicly reachable HTTPS webhook URL. Before launch, also configure database backups, production TLS, monitoring, rate limits at the edge, a payment-refund process, and the actual carrier/fulfillment provider.
