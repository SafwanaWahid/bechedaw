# Bechedaw

**A Full-Stack Community Marketplace for Pre-Owned Goods**

Bechedaw is a community marketplace where people can discover, buy, and sell pre-owned products. It provides a moderated marketplace with verified sellers, secure checkout, order tracking, customer reviews, and an AI-powered shopping assistant.

## Features

### Buyer Features
- Browse approved product listings.
- Search and filter products by category, condition, location, and price.
- Sort listings and navigate paginated results.
- View detailed product information and images.
- Purchase products through SSLCommerz checkout.
- Track orders and confirm delivery.
- Submit reviews for delivered orders.
- Chat with the AI shopping assistant.

### Seller Features
- Apply to become a seller.
- Create and manage product listings.
- Submit listings for administrator approval.
- View sales and order information.
- Update order shipping status.

### Admin Features
- View marketplace statistics and analytics.
- Review and approve or reject seller applications.
- Moderate product listings.
- Monitor orders, users, and revenue.

### AI Assistant
- Powered by Google Gemini.
- Recommends products from approved marketplace listings.
- Answers product-related questions.
- Handles catalogue availability questions using actual listing data.

## Technology Stack

**Frontend**
- Next.js 15
- React 19
- TypeScript
- Tailwind CSS

**Backend**
- Node.js
- Express
- TypeScript
- MongoDB

**Authentication**
- Better Auth
- JWT-based API authentication
- Role-based access control

**Integrations**
- SSLCommerz payment gateway
- Google Gemini API

## Project Structure

```text
bechedaw/
├── client/
│   ├── src/
│   │   ├── app/
│   │   ├── components/
│   │   └── lib/
│   └── package.json
│
├── server/
│   ├── src/
│   │   ├── config/
│   │   ├── middleware/
│   │   ├── modules/
│   │   └── types/
│   └── package.json
│
├── .gitignore
└── README.md
```

## Prerequisites

- Node.js 20 or later
- npm
- MongoDB database
- Better Auth configuration
- Google Gemini API key
- SSLCommerz sandbox credentials for payment testing

## Installation and Setup

### 1. Clone the Repository

```bash
git clone https://github.com/SafwanaWahid/bechedaw.git
cd bechedaw
```

### 2. Configure the Backend

```bash
cd server
npm install
```

Create a `.env` file inside the server directory:

```env
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:3000
SERVER_URL=http://localhost:5000

MONGODB_URI=your_mongodb_connection_string
DB_NAME=bechedaw

BETTER_AUTH_SECRET=your_secret_at_least_32_characters
BETTER_AUTH_URL=http://localhost:3000

GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=your_working_gemini_model

SSLCOMMERZ_STORE_ID=your_store_id
SSLCOMMERZ_STORE_PASSWORD=your_store_password
SSLCOMMERZ_IS_LIVE=false
```

Install dependencies and start the backend:

```bash
npm run dev
```

The backend API runs at `http://localhost:5000`.

### 3. Configure the Frontend

Open another terminal:

```bash
cd client
npm install
```

Create a `.env.local` file inside the client directory:

```env
NEXT_PUBLIC_API_URL=http://localhost:5000/api
```

Start the frontend:

```bash
npm run dev
```

The frontend runs at `http://localhost:3000`.

## Main URLs

| Service | URL |
|---|---|
| Frontend | http://localhost:3000 |
| Backend API | http://localhost:5000/api |
| API Health Check | http://localhost:5000/api/health |

## API Overview

### Public Routes
- `GET /api/health`
- `GET /api/categories`
- `GET /api/listings`
- `GET /api/listings/:id`

### AI Assistant
- `POST /api/ai/chat`

### Buyer and Seller
- `POST /api/orders`
- `GET /api/orders/my`
- `PATCH /api/orders/:id/delivered`
- `POST /api/reviews`
- `GET /api/reviews/my`
- `POST /api/seller/apply`
- `GET /api/seller/listings`
- `POST /api/seller/listings`
- `PATCH /api/seller/listings/:id`
- `PATCH /api/orders/:id/shipped`

### Admin
- `GET /api/admin/overview`
- `GET /api/admin/analytics`
- `GET /api/admin/listings/pending`
- `GET /api/admin/sellers/pending`
- `PATCH /api/admin/listings/:id/status`
- `PATCH /api/admin/sellers/:id/status`

### SSLCommerz Payment Callbacks
- `POST /api/payments/sslcommerz/success`
- `POST /api/payments/sslcommerz/fail`
- `POST /api/payments/sslcommerz/cancel`
- `POST /api/payments/sslcommerz/ipn`

## Security

- Authentication is handled through Better Auth.
- Protected API routes use JWT authentication.
- Role-based access control restricts buyer, seller, and administrator actions.
- Seller listings require administrator approval.
- Payment verification is performed on the backend.
- API keys and payment credentials are kept in server-side environment variables.
- Environment files containing secrets must never be committed to Git.

## Testing

The application has been tested locally for:

- User authentication and session persistence.
- Product browsing, searching, filtering, and sorting.
- Seller application and listing management.
- Administrator dashboard and analytics.
- Order management and reviews.
- Gemini AI product recommendations.
- SSLCommerz sandbox checkout and payment verification.
- Frontend production build.

## Production Build

To create an optimized frontend production build:

```bash
cd client
npm run build
```

## Project Information

- **Project Name:** Bechedaw
- **Live Website:** [Add deployed website URL]
- **GitHub Repository:** https://github.com/SafwanaWahid/bechedaw
- **Admin Test Account:** [Add test account details]
- **Seller Test Account:** [Add test account details]
- **Buyer Test Account:** [Add test account details]

Test account details should only be included if the accounts are safe to share. Never publish real passwords, API keys, database credentials, or payment gateway secrets.

---

**Bechedaw.** A smarter way to give pre-owned products another home.