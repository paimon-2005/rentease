# RentEase — Furniture & Appliance Monthly Rentals

RentEase is a full-stack rental platform for furniture and appliances. Customers browse a catalog, rent items on a 3, 6 or 12 month plan, schedule delivery, pay cash or UPI on delivery, and manage active rentals, extensions, returns, maintenance and disputes from their account. Admins and vendors manage products, stock, pricing, service cities, orders, delivery and pickup schedules, payments, deposit refunds, damage claims, disputes and reports.

## Tech stack

| Part | Stack |
| --- | --- |
| Client | React 18, Vite 6, React Router 6, Tailwind CSS 3, Axios, lucide-react |
| Server | Node.js (18+), Express 4, Mongoose 8, JWT, bcryptjs, express-validator, Helmet, CORS |
| Database | MongoDB (local or MongoDB Atlas) |
| Fonts | Playfair Display (headings) and Poppins (body), loaded from Google Fonts |

## Features

### Customer

- Home page with hero, category cards (furniture and appliances), trust points, featured products and "how it works".
- Catalog with category and product type filters, search, sorting and pagination.
- Product details with tenure choice, quantity, monthly rent, refundable deposit, pay-on-delivery total and related products.
- Cart with one global tenure for all items in the order, saved in the browser.
- Checkout with delivery address, service-city check, delivery date and time slot, validation, and UPI or cash on delivery.
- My Rentals: active and upcoming rentals plus full history.
- Rental details: progress steps, items, plan summary, delivery details, payment schedule, cancel, extend and request return.
- Maintenance requests with category, priority, preferred visit date and status updates from the team.
- Disputes and visible damage claims with admin resolutions.

### Admin / Vendor console

- Dashboard with KPIs and charts: active rentals, monthly recurring rent, stock utilisation, retention, maintenance resolution time, revenue, order status mix, top products and category MRR.
- Products: add and edit products, rent, deposit, tenures, total stock, images, highlights, featured flag and active flag.
- Orders: search, filter by status, open the full order panel, confirm requests, mark delivered, schedule or re-schedule pickups and complete returns.
- Schedules: upcoming deliveries and pickup visits grouped by date.
- Returns: pickup queue, completed returns and deposit refund status.
- Payments: rent, deposit and refund ledger; mark cash/UPI payments as paid; record deposit refunds after pickup is complete.
- Users: view customers and team, change roles, activate or deactivate accounts (you cannot change your own access).
- Maintenance: review requests, set status and add a customer-visible update.
- Damage claims: record and review claims, including deposit deduction flags.
- Disputes: review and resolve or reject disputes with a resolution note.
- Service cities: add, edit, activate/deactivate or remove cities.
- Reports and dashboard data come from live MongoDB aggregations.

### Design

- Warm cream background `#FFF8F3`, peach `#FFCBB0`, creamy pink `#F9D5DC`, accent `#B4534A` and dark text `#3D2C2A`.
- Playfair Display headings, Poppins body, rounded cards, soft shadows, hover motion, loading skeletons, empty states and error states.
- Mobile-first layouts with a responsive storefront navigation, account tabs and an admin sidebar that becomes a drawer on small screens.

## Project structure

```text
rentease/
├── .gitignore
├── README.md
├── client/
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   ├── postcss.config.js
│   ├── tailwind.config.js
│   ├── vite.config.js
│   ├── public/
│   │   ├── favicon.svg
│   │   └── images/
│   │       ├── hero-living.jpg
│   │       ├── category-furniture.jpg
│   │       ├── category-appliances.jpg
│   │       ├── placeholder.svg
│   │       └── products/            # 12 local product photos
│   └── src/
│       ├── main.jsx
│       ├── App.jsx                  # lazy routes
│       ├── index.css                # Tailwind layers and shared component classes
│       ├── lib/
│       │   ├── api.js               # Axios instance and error messages
│       │   └── format.js            # INR, dates, labels and status tones
│       ├── context/
│       │   ├── AuthContext.jsx
│       │   ├── CartContext.jsx
│       │   └── ToastContext.jsx
│       ├── components/
│       │   ├── Navbar.jsx, Footer.jsx, Layout.jsx
│       │   ├── ProductCard.jsx, Pagination.jsx, Modal.jsx
│       │   ├── StatusBadge.jsx, StateBlocks.jsx
│       │   ├── AuthShell.jsx, ProtectedRoute.jsx, AdminRoute.jsx
│       │   └── admin/
│       │       ├── OrderModal.jsx
│       │       └── RefundModal.jsx
│       └── pages/
│           ├── Home.jsx, Products.jsx, ProductDetail.jsx
│           ├── Cart.jsx, Checkout.jsx
│           ├── Login.jsx, Register.jsx, NotFound.jsx
│           ├── account/
│           │   ├── Rentals.jsx, OrderDetail.jsx
│           │   └── Maintenance.jsx, Support.jsx
│           └── admin/
│               ├── AdminLayout.jsx, Dashboard.jsx
│               ├── Products.jsx, Orders.jsx, Schedules.jsx
│               ├── Returns.jsx, Payments.jsx, Users.jsx
│               ├── Maintenance.jsx, Claims.jsx, Disputes.jsx
│               └── Cities.jsx
└── server/
    ├── .env.example
    ├── package.json
    └── src/
        ├── index.js                 # server entry
        ├── app.js                   # Express app, CORS, routes, error handlers
        ├── seed.js                  # seed script (replaces existing data)
        ├── config/db.js             # MongoDB connection with Atlas DNS fallback
        ├── middleware/
        │   ├── auth.js              # JWT auth and role checks
        │   ├── validate.js          # express-validator result handler
        │   └── error.js             # 404 and error handler
        ├── models/
        │   ├── User.js, Product.js, ServiceCity.js
        │   ├── Order.js, Payment.js
        │   └── MaintenanceRequest.js, DamageClaim.js, Dispute.js
        ├── services/orderService.js  # stock, orders, payments, refunds
        ├── utils/helpers.js
        └── routes/
            ├── auth.js, products.js, cities.js
            ├── orders.js, maintenance.js, disputes.js
            └── admin/
                ├── index.js
                ├── products.js, orders.js, payments.js
                ├── users.js, maintenance.js, claims.js
                ├── disputes.js, cities.js, reports.js
```

## Local setup

### Prerequisites

- Node.js 18 or newer and npm.
- A MongoDB database: a local server (`mongodb://127.0.0.1:27017/rentease`) or a MongoDB Atlas cluster.

### 1. Server

```bash
cd server
npm install
cp .env.example .env
```

Edit `server/.env`:

| Variable | Purpose |
| --- | --- |
| `PORT` | API port, default `5000`. |
| `NODE_ENV` | `development` or `production`. |
| `MONGO_URI` | MongoDB connection string including the database name. |
| `DNS_SERVERS` | Optional. Public DNS servers used only when the local DNS refuses an Atlas SRV lookup. Defaults to `1.1.1.1,8.8.8.8,9.9.9.9,8.8.4.4`. |
| `JWT_SECRET` | Long random string used to sign login tokens. Change this in production. |
| `JWT_EXPIRES_IN` | Token lifetime, default `7d`. |
| `CLIENT_URL` | Comma-separated allowed browser origins, for example `http://localhost:5173,http://127.0.0.1:5173`. |
| `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Admin account created by `npm run seed`. |

Then seed the database and start the API:

```bash
npm run seed
npm run dev        # or: npm start
```

`npm run seed` **deletes existing documents** in the RentEase collections (users, products, orders, payments, maintenance requests, damage claims, disputes and service cities) in the database named by `MONGO_URI`, then inserts clean sample data. Do not run it against a database with real data. You can run it again at any time to reset the demo.

Useful scripts:

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the API with Node watch mode on `http://127.0.0.1:5000`. |
| `npm start` | Starts the API without watch mode. |
| `npm run seed` | Resets and repopulates sample data. |

Health check: `GET http://127.0.0.1:5000/api/health`.

### 2. Client

Open a second terminal:

```bash
cd client
npm install
cp .env.example .env
npm run dev
```

Open `http://127.0.0.1:5173`.

In development, leave `VITE_API_URL` empty. Vite proxies `/api` to `http://127.0.0.1:5000`. For a production build, set `VITE_API_URL` to the full API URL including `/api`, for example `https://api.rentease.example.com/api`.

Useful scripts:

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts Vite on `http://127.0.0.1:5173`. |
| `npm run build` | Creates the production bundle in `client/dist`. |
| `npm run preview` | Serves the production build on `http://127.0.0.1:4173`. |

## Demo accounts

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@rentease.in` | `Admin@123` |
| Customer | `aarav@example.com` | `User@123` |
| Customer | `meera@example.com` | `User@123` |

Admin credentials come from `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `server/.env` when the seed runs. The login page has demo buttons that fill these accounts. Change all passwords before a public deployment.

Seed data includes 12 products across beds, sofas, tables, fridges, washing machines and TVs, 6 service cities, 3 accounts, 5 sample orders in different states (confirmed, active, return requested, returned), payment ledger rows, maintenance requests, a damage claim and disputes.

## Roles and access

- `user`: default role for every registration. Can browse, rent and use the account pages.
- `admin` and `vendor`: can open the `/admin` console and call `/api/admin/*` endpoints.
- Registration always creates a `user`. An admin can change roles in **Users** but cannot change their own role or active state.
- Passwords are hashed with bcrypt. Login returns a JWT; the client sends it as `Authorization: Bearer <token>`.

## Order and payment rules

- One global tenure (`3`, `6` or `12` months) applies to every item in an order.
- Order statuses: `pending`, `confirmed`, `active`, `return_requested`, `returned`, `cancelled`.
- Stock is reserved atomically when an order is created. If any line fails, earlier reservations are rolled back. Cancelling a pending or confirmed order returns stock; pickup completion returns stock for renters who have taken delivery.
- Orders can be cancelled before delivery. Only active orders can be extended or returned.
- Every order gets payment ledger rows: one security deposit row, one row per monthly rent instalment, and separate refund rows when a refund is recorded.
- Payments are cash or UPI on delivery for now. Each payment stores `method`, `amount`, `status`, `dueDate` and optional paid/refunded timestamps and notes.
- An admin marks pending payments as paid. Deposit refunds are blocked until the order status is `returned` and the deposit is `paid`; a deposit cannot be refunded twice.
- The Payment model already has `gatewayOrderId` and `gatewayPaymentId` fields and a `razorpay` method value, but checkout and admin routes accept only `cash` and `upi` today.

### Adding Razorpay later

1. Add Razorpay server credentials to `server/.env` (never in the client).
2. Create a Razorpay order on the server for the pay-on-delivery amount and return the order id and public key id to the client.
3. Open Razorpay Checkout in the client and send the payment id and signature to a server verification endpoint.
4. Verify the signature on the server, then create or mark the matching ledger rows as `paid` with method `razorpay`, storing `gatewayOrderId` and `gatewayPaymentId`.
5. Add webhook handling for payment capture and refund events so status changes do not depend only on the browser.

## API overview

All responses are JSON. Protected routes require a bearer token. Admin routes require the `admin` or `vendor` role.

| Method and path | Access | Purpose |
| --- | --- | --- |
| `GET /api/health` | Public | Health check. |
| `POST /api/auth/register` | Public | Create a customer account and return a token. |
| `POST /api/auth/login` | Public | Sign in and return a token. |
| `GET /api/auth/me` | Signed in | Current user profile. |
| `PATCH /api/auth/me` | Signed in | Update own profile details. |
| `GET /api/products` | Public | List active products with filters, sorting and pagination. |
| `GET /api/products/:slug` | Public | Product details by slug. |
| `GET /api/cities` | Public | Active service cities. |
| `POST /api/orders` | Signed in | Create an order, reserve stock and create payment rows. |
| `GET /api/orders/my` | Signed in | Own orders. |
| `GET /api/orders/:id` | Signed in (owner) | Order details with payments. |
| `POST /api/orders/:id/cancel` | Signed in (owner) | Cancel a pending or confirmed order and restore stock. |
| `POST /api/orders/:id/extend` | Signed in (owner) | Extend an active rental and add rent rows. |
| `POST /api/orders/:id/return` | Signed in (owner) | Request a return with pickup date and slot. |
| `GET /api/maintenance/my`, `POST /api/maintenance` | Signed in | Own maintenance requests and create one. |
| `GET /api/disputes/my`, `POST /api/disputes` | Signed in | Own disputes and raise one. |
| `GET /api/disputes/claims/my` | Signed in | Own damage claims. |
| `GET /api/admin/reports/overview` | Admin / vendor | Dashboard KPIs, charts and recent orders. |
| `GET/POST /api/admin/products`, `PATCH /api/admin/products/:id` | Admin / vendor | Manage products. |
| `GET /api/admin/products/stock/summary` | Admin / vendor | Stock summary. |
| `GET /api/admin/orders`, `GET /api/admin/orders/schedules`, `GET /api/admin/orders/returns` | Admin / vendor | Order lists and schedule queues. |
| `GET /api/admin/orders/:id` | Admin / vendor | Full order with customer and payments. |
| `PATCH /api/admin/orders/:id/status` | Admin / vendor | Confirm or activate an order. |
| `PATCH /api/admin/orders/:id/pickup` | Admin / vendor | Set pickup date and slot. |
| `PATCH /api/admin/orders/:id/complete-return` | Admin / vendor | Close the rental and restore stock. |
| `GET /api/admin/payments` | Admin / vendor | Payment ledger with summary totals. |
| `PATCH /api/admin/payments/:id/paid` | Admin / vendor | Mark a payment as paid. |
| `PATCH /api/admin/payments/:id/refund` | Admin / vendor | Record a deposit refund. |
| `GET /api/admin/users`, `PATCH /api/admin/users/:id` | Admin / vendor | View users, change role or active state. |
| `GET/PATCH /api/admin/maintenance(/:id)` | Admin / vendor | View and update maintenance requests. |
| `GET/POST /api/admin/claims`, `PATCH /api/admin/claims/:id` | Admin / vendor | View and manage damage claims. |
| `GET /api/admin/disputes`, `PATCH /api/admin/disputes/:id` | Admin / vendor | View and resolve disputes. |
| `GET/POST /api/admin/cities`, `PATCH/DELETE /api/admin/cities/:id` | Admin / vendor | Manage service cities. |

## Production notes

- Set `NODE_ENV=production`, use a strong `JWT_SECRET` and a production `MONGO_URI`.
- Set `CLIENT_URL` to the exact frontend origin(s). In production, CORS allows only origins listed there.
- Build the client with `npm run build` and set `VITE_API_URL` before building.
- Serve `client/dist` from a static host or reverse proxy, and serve the API behind HTTPS.
- Update the seeded admin password and do not run the seed script against production data.
- Product, category and hero photos are local files under `client/public/images`. They are stock photos from Unsplash and are stored locally so the app does not depend on external image requests. Replace them with your own product photography before launch and review the Unsplash licence for your use.
- Product image paths are relative URLs (for example `/images/products/cloud-bed.jpg`). To use a CDN later, store absolute URLs in the product `image` field.

## Troubleshooting

- **Atlas SRV lookup fails:** the server logs an SRV retry and reconnects using `DNS_SERVERS` (default `1.1.1.1,8.8.8.8,9.9.9.9,8.8.4.4`). Check that your network allows DNS over UDP/TCP to those servers, or use a standard connection string.
- **Blank page or API errors on a different port:** confirm the server runs on `5000`, or update the Vite proxy target in `client/vite.config.js`. `CLIENT_URL` must include the browser origin.
- **Products or orders look empty:** run `npm run seed` in `server/` and check the seed log for product, order and payment counts.
- **Port already in use:** change `PORT` in `server/.env` and update the Vite proxy target, or stop the other process.

## License and credits

This project was built as a complete RentEase demo application. Fonts are from Google Fonts (Playfair Display and Poppins, SIL Open Font License). Icons are from lucide-react (ISC License). Photos are from Unsplash and are bundled locally in `client/public/images`.
