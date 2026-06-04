# LastNight — Smart Exam Preparation Platform

Production-ready deployment with real payments, server-side auth, and database.

## Architecture

```
Frontend (public/index.html)
    │
    ├── /api/auth/signup   → Create account (bcrypt + JWT)
    ├── /api/auth/login    → Verify password, return JWT
    ├── /api/create-order  → Create Razorpay order (requires JWT)
    ├── /api/verify-payment→ Verify signature, store subscription (requires JWT)
    ├── /api/check-plan    → Return active plan from DB (requires JWT)
    └── /api/chat          → Proxy to OpenAI (checks JWT + plan limits)
                │
        Supabase (Postgres DB)
        ├── users table
        └── subscriptions table
```

## Setup (20 minutes)

### 1. Supabase (Free Database)
1. Go to [supabase.com](https://supabase.com), create a project
2. Go to **SQL Editor** → paste contents of `schema.sql` → Run
3. Go to **Settings → API** → copy:
   - **Project URL** → `SUPABASE_URL`
   - **service_role key** (under "Project API keys") → `SUPABASE_SERVICE_KEY`

### 2. Razorpay (Payment Gateway)
1. Go to [razorpay.com](https://razorpay.com), create an account
2. Go to **Settings → API Keys → Generate**
3. Copy:
   - **Key ID** → `RAZORPAY_KEY_ID`
   - **Key Secret** → `RAZORPAY_KEY_SECRET`
4. Use **Test Mode** keys first (`rzp_test_...`), switch to Live after testing

### 3. OpenAI
1. Go to [platform.openai.com/api-keys](https://platform.openai.com/api-keys)
2. Create a new key → `OPENAI_API_KEY`

### 4. JWT Secret
Run this in terminal to generate:
```bash
openssl rand -hex 32
```
Copy the output → `JWT_SECRET`

### 5. Deploy to Vercel
1. Push this folder to a GitHub repo
2. Go to [vercel.com](https://vercel.com) → Import repo
3. Add all 6 environment variables:
   - `OPENAI_API_KEY`
   - `RAZORPAY_KEY_ID`
   - `RAZORPAY_KEY_SECRET`
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_KEY`
   - `JWT_SECRET`
4. Deploy

## Payment Flow

```
User clicks "Get Plan"
    → Frontend calls POST /api/create-order (with JWT)
    → Backend creates Razorpay order, returns order_id
    → Frontend opens Razorpay checkout popup
    → User pays via UPI/Card/NetBanking
    → Razorpay returns payment_id + signature
    → Frontend calls POST /api/verify-payment
    → Backend verifies HMAC-SHA256 signature
    → Backend stores subscription in Supabase
    → Frontend updates UI
```

## Security

- **API key** never leaves the server
- **Passwords** hashed with bcrypt (12 rounds)
- **JWT** for session management (30-day expiry)
- **Razorpay signature** verified server-side with HMAC-SHA256
- **Plan access** checked server-side on every API call
- **No secrets in frontend** code

## Local Development

```bash
npm install
cp .env.example .env   # fill in your keys
npx vercel dev          # runs at localhost:3000
```

## Going Live

1. Switch Razorpay keys from `rzp_test_` to `rzp_live_`
2. Update env vars in Vercel
3. Add custom domain in Vercel → Settings → Domains
