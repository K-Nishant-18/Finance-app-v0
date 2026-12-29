# 💸 finance.

> The private money workspace that actually respects your privacy.  
> **Email-only OTP authentication** · **Indian rupee-first** · **April–March financial year** · **No phone numbers ever**

---

<p align="center">
  <img src="https://img.shields.io/badge/Java-21-blue?logo=java" />
  <img src="https://img.shields.io/badge/Spring%20Boot-3-green?logo=spring-boot" />
  <img src="https://img.shields.io/badge/React-19-blue?logo=react" />
  <img src="https://img.shields.io/badge/Vite-7-yellow?logo=vite" />
  <img src="https://img.shields.io/badge/MySQL-8.4-orange?logo=mysql" />
  <img src="https://img.shields.io/badge/Tailwind-CSS-0ea5e9?logo=tailwindcss" />
  <img src="https://img.shields.io/badge/License-MIT-yellow" />
</p>

---

## 🎯 Why finance. exists

Most finance apps treat you like a product.  
They want your phone number, your bank login, your location, and permission to sell your data.

**finance.** is built differently.

| Traditional apps | finance. |
|------------------|----------|
| Force you to create a password you'll forget | **Email OTP — no passwords to remember** |
| Require phone number for "security" | **No phone numbers. Ever.** |
| USD-first, INR tacked on | **Indian rupee-native, April–March FY** |
| Sell behavioral data to advertisers | **Your data stays yours** |
| Complex onboarding that takes minutes | **Sign up in 30 seconds, demo in 3** |

---

## ✨ What makes it special

### 📧 Email-only authentication
Sign up with your email. Get a 6-digit code in your inbox. Verify it. You're in.  
No password reset loops. No SIM-swap attacks. No phone number harvested.

### 🇮🇳 Built for India
Indian rupees are the default currency. The April–March financial year is baked into budgets, taxes, and reports — not an afterthought.

### 🔒 Privacy by design
- **BCrypt** password hashing (cost 12)
- **15-minute** short-lived access tokens
- **Rotating** refresh tokens stored in HttpOnly, Secure cookies
- Every transaction is scoped to your account — period

### 🧪 Try before you commit
Explore the full workspace with illustrative sample data in **demo mode** before creating an account.

### 📱 Beautiful everywhere
Desktop sidebar, mobile bottom nav + drawer, dark theme by default. Finance that fits in your pocket.

---

## 📊 What's inside

| Module | What it does |
|--------|--------------|
| **Overview** | Income vs. expense, top categories, monthly trends at a glance |
| **Transactions** | Create, edit, delete, filter, CSV export — every rupee accounted for |
| **Accounts & Categories** | Wallets, bank accounts, custom income/expense categories |
| **Budgets** | Set limits, watch progress in real time |
| **Investments & Portfolio** | Track holdings and net worth growth |
| **Goals & Net Worth** | Set targets, measure financial health |
| **Assets, Loans & Liabilities** | Know what you own and what you owe |
| **Subscriptions** | Catch silent monthly drains before they add up |
| **Taxes & Reports** | India-focused tax views, April–March reporting |
| **Financial Documents** | Securely store and organize paperwork |
| **Insights** | AI-powered spending analysis |
| **Finance Assistant** | Chat with your data — "What did I spend on groceries last month?" |

---

## 🚀 Get started in 2 minutes

### Option 1: Docker Compose (recommended)

```bash
git clone <your-repo>
cd finance-app-v0

cp .env.example .env
# Edit .env — set JWT_SECRET and database passwords

docker compose up --build
```

Then open **http://localhost:5173**.

### Option 2: Manual

```bash
# Backend
cd backend
./mvnw spring-boot:run

# Frontend (new terminal)
cd frontend
pnpm install --frozen-lockfile
pnpm run dev
```

---

## 🔐 Authentication made simple

```
Register → Email OTP → Verify → In (30 seconds)
Login    → Email + Password → In (5 seconds)
Forgot   → Email → Reset Code → New Password (1 minute)
```

**Security under the hood:**
- Email OTP — no phone numbers, zero SIM-swap risk
- BCrypt cost 12 password hashing
- Access tokens expire in 15 minutes
- Refresh tokens rotate automatically, stored in secure cookies
- Your data is yours alone — no cross-user access

---

## ⚙️ Environment variables

| Variable | Purpose |
|----------|---------|
| `JWT_SECRET` | Signs access tokens (`openssl rand -base64 32`) |
| `DATABASE_PASSWORD` | Your MySQL password |
| `COOKIE_SECURE` | `true` for production HTTPS |
| `MAIL_HOST` / `MAIL_PORT` | SMTP for OTP emails |
| `MAIL_USERNAME` / `MAIL_PASSWORD` | Gmail + App Password for real OTP delivery |

No mail configured? OTPs print to the backend console so you can still test everything locally.

---

## 🛠 Tech stack

**Frontend:** React 19 · Vite 7 · Tailwind CSS 4 · Zustand · TanStack Query · react-hook-form · framer-motion · lucide-react  
**Backend:** Java 21 · Spring Boot 3.5 · Spring Security OAuth2 JWT · Spring Data JPA · Flyway  
**Database:** MySQL 8.4  
**Auth:** Email OTP + rotating refresh cookies  
**Docs:** Swagger UI at `http://localhost:8080/swagger-ui/index.html`

---

## 📜 License

MIT License — build on it, break it, make it yours.

---

<sup>finance. — Your money. Your rules. Your privacy.</sup>