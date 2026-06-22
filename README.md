# JITMaster - Smart Inventory Management System

A web-based Smart Inventory Management System with Just-In-Time (JIT) approach, built for small and medium-scale businesses. Real-time stock tracking, automated reorder suggestions, structured purchasing workflows, and role-based dashboards.

## Tech Stack

- **Frontend:** Next.js 15, React 18, Tailwind CSS, Recharts, Zustand, React Hook Form
- **Backend:** NestJS, TypeScript, Passport JWT, Socket.IO
- **Database:** MongoDB with Mongoose
- **AI:** Rule-based chatbot with optional LLM integration

## Features

- Real-time inventory tracking (stock-in/stock-out with auto-updated quantities)
- JIT reorder engine (cron-based stock monitoring, auto-generated reorder suggestions)
- Purchase workflow (request → approval → order → delivery → auto stock-in)
- Supplier management with performance tracking
- Real-time notifications via WebSocket
- Demand heatmap analytics (day/hour/product/category)
- Reports (fast/slow moving products, stock valuation, supplier performance)
- AI Business Advisor chatbot
- Role-based access control (4 roles)
- Dark/Light theme toggle
- Responsive design

## User Roles

| Role | Access |
|------|--------|
| **Admin** | Full system control, user/product/supplier CRUD, approve requests, JIT config, reports, heatmap |
| **Stock Maintainer** | Stock in/out, inventory view, transaction history, create purchase requests |
| **Purchasing Officer** | Purchase requests/orders, supplier management, restocking coordination |
| **Supplier** | View inventory status, view purchase orders, profile management |

## Prerequisites

- Node.js 18+
- MongoDB (running locally or Atlas connection string)
- npm

## Setup

### 1. Clone the repository

```bash
git clone https://github.com/Kithmi1/JITMaster.git
cd JITMaster
```

### 2. Backend setup

```bash
cd JITMaster-backend
npm install
```

Create a `.env` file (or edit the existing one):

```env
PORT=3001
MONGODB_URI=mongodb://localhost:27017/jitmaster
JWT_SECRET=your-secret-key-here
JWT_EXPIRATION=24h
CORS_ORIGIN=http://localhost:3000,http://localhost:3002
```

Start the backend:

```bash
npm run start:dev
```

Seed demo users:

```bash
npm run seed
```

### 3. Frontend setup

```bash
cd JITMaster-frontend
npm install
```

Create `.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:3001/api
NEXT_PUBLIC_WS_URL=http://localhost:3001
```

Start the frontend:

```bash
npm run dev
```

### 4. Open in browser

Navigate to `http://localhost:3000` (or the port shown in terminal).

## Demo Credentials

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@jitmaster.com | Admin@123 |
| Stock Maintainer | stock@jitmaster.com | Stock@123 |
| Purchasing Officer | purchasing@jitmaster.com | Purchase@123 |
| Supplier | supplier@jitmaster.com | Supplier@123 |

## API Documentation

Swagger docs available at `http://localhost:3001/api/docs` when the backend is running.

## Project Structure

```
JITMaster/
├── JITMaster-backend/          # NestJS backend (13 modules)
│   └── src/
│       ├── common/             # Guards, decorators, enums, filters
│       └── modules/
│           ├── auth/           # JWT authentication
│           ├── users/          # User management
│           ├── products/       # Product & category CRUD
│           ├── stock/          # Stock-in/out transactions
│           ├── suppliers/      # Supplier management
│           ├── purchase-requests/  # Purchase request lifecycle
│           ├── purchase-orders/    # Purchase order pipeline
│           ├── reorder/        # JIT reorder rules & cron engine
│           ├── notifications/  # Real-time WebSocket notifications
│           ├── dashboard/      # Role-specific stats aggregation
│           ├── demand-heatmap/ # Demand pattern analytics
│           ├── reports/        # Inventory & supplier reports
│           └── chatbot/        # AI inventory assistant
├── JITMaster-frontend/         # Next.js frontend (40 pages)
│   ├── components/             # Reusable UI components
│   ├── lib/                    # API client, auth helpers
│   ├── store/                  # Zustand state management
│   └── pages/
│       ├── admin/              # 14 admin pages
│       ├── stock-maintainer/   # 9 stock maintainer pages
│       ├── purchasing-officer/ # 8 purchasing officer pages
│       └── supplier/           # 5 supplier pages
└── README.md
```

## Group Details

**Group No:** IIT 12
**Course:** IIT 372-2 - Project II
**University:** Uva Wellassa University of Sri Lanka

| Name | Index Number |
|------|-------------|
| D.L.Ketipearachchi | UWU/IIT/22/028 |
| G.M.G.Madushanka | UWU/IIT/22/035 |
| D.M.S.I.Dissanayake | UWU/IIT/22/070 |
| D.M.M.K.Premalal | UWU/IIT/22/082 |

**Supervisor:** Ms. C.S.D. Ellepola
**Co-supervisor:** Ms. R.W.V.N.D.Rajapaksha
