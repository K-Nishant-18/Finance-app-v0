# finance.

A responsive personal-finance workspace for Indian rupees and April–March financial years. The repository contains a React/Vite client and a Spring Boot API backed by MySQL and Flyway.

## Local development

1. Copy `.env.example` to `.env`. Replace `JWT_SECRET` with a newly generated Base64 secret (`openssl rand -base64 32`) and change both local database passwords.
2. Start the database, API, and frontend with `docker compose up --build`.
3. Open `http://localhost:5173`, create an account, and add transactions. Swagger UI is available at `http://localhost:8080/swagger-ui/index.html`.

The Compose database port is bound to localhost. Do not reuse the example database credentials or a development JWT secret in a deployed environment. Set `COOKIE_SECURE=true` and a production HTTPS origin for deployment.

## Running without Compose

Start MySQL 8.4 with a database named `finance`, then run the API from `backend/` with `JWT_SECRET`, `DATABASE_URL`, `DATABASE_USER`, and `DATABASE_PASSWORD` configured. Run the frontend from `frontend/` with `pnpm install --frozen-lockfile` followed by `pnpm run dev`; its `/api` proxy targets `http://localhost:8080` by default and can be changed with `VITE_API_PROXY_TARGET`.

Flyway applies versioned migrations on API startup. Hibernate schema auto-update is disabled. The API uses short-lived bearer access tokens and rotating, HttpOnly refresh cookies; transaction reads and mutations are scoped to the authenticated user.

## Frontend scope and preview data

The React/Vite frontend includes the responsive finance workspace and screens for Overview, Transactions, Expenses, Income, Budgets, Investments, Portfolio, Net Worth, Goals, Assets, Loans & Liabilities, Subscriptions, Taxes, Reports, Analytics, Financial Documents, Insights, Accounts, Categories & Tags, Settings, and the Design System. Use the sidebar on desktop or the navigation drawer and bottom bar on mobile to move between modules.

Transactions, accounts, and categories use authenticated, user-scoped API persistence. The Transactions screen supports create, list, filter, edit, delete, and CSV export. Accounts and categories support create, update, archive, and listing; new users receive starter income and expense categories. The floating finance assistant streams Claude responses through the AI SDK and uses server-side tools for transaction history and exact category-spend totals. It can return transaction drafts, but does not write financial data; the user must confirm changes in the regular transaction flow.

Other module dashboards and their charts still use illustrative sample data. Wealth, budget, tax, report, and document CRUD, uploads, exports, and the other planned AI features are not implemented yet. Tax estimates shown in those preview modules are not tax advice. The assistant sends only transaction descriptions, categories, amounts, types, and dates to the model when a tool is used; it does not send account numbers or notes.

With Compose, the Next.js AI route is started as the `ai` service and the Vite proxy routes assistant requests to it. Without Compose, start MySQL and the API, then start the root Next.js app with `FINANCE_API_URL=http://localhost:8080` and `pnpm run dev`; in a second terminal start the client with `pnpm --dir frontend run dev`. The Vite `/api` proxy defaults to `http://localhost:8080` and the AI-route proxy defaults to `http://localhost:3000`. AI Gateway access is automatic in Vercel deployments; local model access depends on the local AI Gateway authentication setup.

## Verification

- Frontend production bundle: `pnpm --dir frontend run build`
- Backend tests: `mvn -B test` from `backend/`
- Full local stack: `docker compose up --build`

The frontend can be developed and built independently, but authenticated sign-in and saved transactions require the API and database. The other finance modules remain frontend preview screens backed by illustrative sample data until their APIs are implemented.
