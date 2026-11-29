# NASMS Frontend — National Agricultural Support & Monitoring System

Web portal for **NASMS (National Agricultural Support & Monitoring System)**, built for the **Ministry of Agriculture & Livestock Development, Republic of Kenya**. The application connects **Kenyan farmers**, **verified agrovet suppliers**, and **Ministry administrators** across seasonal financing, farm input distribution, and harvest trading.

---

## Key Features

### Farmer Portal (`/farmer/*`)
- **Dashboard & Credit Health**: Track open seasonal loans, outstanding balances, upcoming due dates, and overall repayment score.
- **Seasonal Loans & Packages**: Browse acreage-matched loan packages (`CASH_LOAN` and `INPUT_LOAN`) and apply for seasonal support.
- **M-Pesa Loan Repayments**: Initiate STK Push repayments (`KES`) directly from the browser with live payment status tracking.
- **Farm Input Requests & Real-Time Tracking**: Browse verified agrovet catalogues with package sizes (`kg` / `litres`), submit multi-agrovet input requests, and follow a 5-stage progress tracker (*Submitted → Ministry Approved → Forwarded → Agrovet Accepted → Fulfilled*).
- **Collection Notifications**: Receive in-app alerts via the notification bell and request cards as soon as an agrovet approves inputs for pickup.
- **Harvest Marketplace & Produce Orders**: List harvested produce for sale or purchase produce from other verified farmers using M-Pesa.

### Agrovet Portal (`/agrovet/*`)
- **Application & Onboarding**: Self-service registration for agrovet businesses with product category selection and bank/account details.
- **Product & Inventory Management**: Add, edit, and deactivate agricultural inputs with package units, pricing, and stock level alerts (`IN_STOCK`, `LOW_STOCK`, `OUT_OF_STOCK`).
- **Order Fulfillment**: Review forwarded farmer input orders, reveal farmer contact details upon approval, and mark orders fulfilled.
- **Ministry Earnings & Payouts**: Track total earnings from fulfilled orders, disbursed payments from the Ministry, and amounts awaiting payout.

### Ministry Admin Portal (`/admin/*`)
- **Analytics & Season Comparison**: Monitor farmers, issued loans, canceled loans, support funds, remaining season budgets, utilization rates, and cross-season growth charts.
- **Agrovet Approvals & Oversight**: Approve or reject new agrovet applications, manage active/inactive agrovet accounts, and inspect nationwide agrovet inventory.
- **Agrovet Payout Disbursements**: View pending balances owed to each agrovet per fulfilled order and record disbursements with EFT/M-Pesa reference codes.
- **Input Request Review & Forwarding**: Approve or reject farmer input requests and forward approved items to the respective agrovets.
- **Seasons, Loan Packages & Farmers**: Manage planting seasons and budgets, configure seasonal loan packages, oversee all loans and produce orders, and activate/deactivate farmer accounts.

---

## Tech Stack

- **Framework**: React 19 + TypeScript + Vite
- **Styling**: Tailwind CSS (`@tailwindcss/vite`) with custom warm agricultural palette (`Fraunces` & `Instrument Sans`)
- **Data Fetching & Caching**: TanStack Query (`@tanstack/react-query`) + Axios
- **Forms & Validation**: React Hook Form + Zod
- **Routing & Icons**: React Router v7 + Lucide React
- **Charts**: Recharts

---

## Project Structure

```text
src/
├── api.ts                  # Typed Axios client, JWT interceptors, error parser & domain types
├── auth.tsx                # Authentication context & session management
├── hooks.ts                # Reusable domain hooks (loans, National ID prompt)
├── ui.tsx                  # Shared UI components (Badge, PasswordInput, AuthStage, Footer, KES formatter)
├── index.css               # Theme tokens, typography, and custom styles
├── App.tsx                 # Role-based route guards, navigation shell, and farmer notifications
└── pages/
    ├── Home.tsx            # Public landing page
    ├── Login.tsx           # Sign-in page
    ├── Register.tsx        # Multi-step farmer registration
    ├── AgrovetApply.tsx    # Agrovet onboarding application
    ├── farmer/             # Farmer dashboard, loans, packages, inputs, requests, repay, marketplace, produce, profile
    ├── agrovet/            # Agrovet dashboard, products, orders
    └── admin/              # Analytics, approvals, agrovets, payouts, requests, produce, farmers, loans, products, seasons, packages
```

---

## Getting Started

### Prerequisites
- **Node.js** 20+ and **npm**
- Running **NASMS Spring Boot Backend** (default: `http://localhost:8080`)

### 1. Clone & Install Dependencies
```bash
git clone <your-frontend-repo-url>
cd <your-frontend-folder>
npm install
```

### 2. Configure Environment Variables
Create a `.env` file in the project root:
```env
VITE_API_BASE_URL=http://localhost:8080
```

### 3. Run the Development Server
```bash
npm run dev
```
Open `http://localhost:5173` in your browser.

---

## Production Build & Deployment

### Build for Production
```bash
npm run build
```
Outputs static assets to `dist/`.

### Deploying on Vercel / Netlify
1. Connect your GitHub repository to **Vercel** or **Netlify**.
2. Set the environment variable:
   ```env
   VITE_API_BASE_URL=https://your-backend-domain.com
   ```
3. Ensure SPA rewrites are configured (`vercel.json` or `_redirects`) so client-side routes resolve to `/index.html`:
   ```json
   {
     "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
   }
   ```
