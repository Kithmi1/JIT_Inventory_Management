<div align="center">

# JITMaster

### Smart Inventory Management System

[![NestJS](https://img.shields.io/badge/NestJS-E0234E?style=for-the-badge&logo=nestjs&logoColor=white)](https://nestjs.com/)
[![Next.js](https://img.shields.io/badge/Next.js-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![MongoDB](https://img.shields.io/badge/MongoDB-47A248?style=for-the-badge&logo=mongodb&logoColor=white)](https://www.mongodb.com/)
[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Socket.IO](https://img.shields.io/badge/Socket.IO-010101?style=for-the-badge&logo=socketdotio&logoColor=white)](https://socket.io/)
[![JWT](https://img.shields.io/badge/JWT-000000?style=for-the-badge&logo=jsonwebtokens&logoColor=white)](https://jwt.io/)

<br />

A web-based inventory management system with a **Just-In-Time (JIT)** approach, built for small and medium-scale businesses. Features real-time stock tracking, automated reorder suggestions, structured purchasing workflows, POS checkout, and role-based dashboards.

<br />

![Node.js](https://img.shields.io/badge/node-%3E%3D18.0.0-brightgreen?style=flat-square&logo=nodedotjs)
![License](https://img.shields.io/badge/license-Academic-blue?style=flat-square)
![Platform](https://img.shields.io/badge/platform-Web-orange?style=flat-square&logo=googlechrome)
![Status](https://img.shields.io/badge/status-Active-success?style=flat-square)

</div>

---

## Table of Contents

- [Features](#-features)
- [Architecture](#-architecture)
- [User Roles](#-user-roles)
- [Prerequisites](#-prerequisites)
- [Installation](#-installation)
- [Demo Credentials](#-demo-credentials)
- [Seed Data](#-seed-data)
- [API Documentation](#-api-documentation)
- [Project Structure](#-project-structure)
- [Group Details](#-group-details)

---

## Features

<table>
<tr>
<td width="50%">

### Inventory & Stock
- Real-time inventory tracking (stock-in / stock-out)
- Auto-updated quantities across the system
- Weight-based and unit-based product support
- Low-stock and out-of-stock alerts
- Full transaction history with audit trail

</td>
<td width="50%">

### JIT Reorder Engine
- Cron-based stock level monitoring
- Configurable reorder points and quantities
- Auto-generated reorder suggestions
- Priority-based restocking (critical / high / medium / low)
- Auto-create purchase requests on threshold breach

</td>
</tr>
<tr>
<td>

### Purchase Workflow
- Request → Approval → Order → Delivery → Auto Stock-In
- Multi-item purchase orders
- Status tracking (draft → confirmed → shipped → delivered)
- Supplier assignment and lead time management
- Admin review with approve / reject and notes

</td>
<td>

### POS & Sales
- Barcode scanning and product search
- Cart management with quantity editing
- Weight-based pricing (Rs/kg)
- Customer info capture (optional)
- Sales history and sale returns processing

</td>
</tr>
<tr>
<td>

### Analytics & Reports
- Fast / slow moving product analysis
- Stock valuation reports
- Supplier performance tracking
- Demand heatmap (day-of-week, hourly, category)
- Top products by demand visualization

</td>
<td>

### System
- Role-based access control (5 roles)
- Real-time notifications via WebSocket
- AI Business Advisor chatbot
- Dark / Light theme toggle
- Responsive design with collapsible sidebar
- Supplier management with ratings

</td>
</tr>
</table>

---

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        Client (Browser)                         │
│                   Next.js 15 + React 18 + Tailwind CSS          │
│               Zustand (State) │ Recharts (Charts) │ Axios       │
└────────────────────────┬───────────────────┬────────────────────┘
                         │ REST API          │ WebSocket
                         ▼                   ▼
┌─────────────────────────────────────────────────────────────────┐
│                     NestJS Backend (Port 3001)                  │
│  ┌──────────┐ ┌──────────┐ ┌───────────┐ ┌──────────────────┐  │
│  │   Auth   │ │  Users   │ │ Products  │ │   Stock (In/Out) │  │
│  │  (JWT)   │ │  (CRUD)  │ │ (CRUD)    │ │  (Transactions)  │  │
│  └──────────┘ └──────────┘ └───────────┘ └──────────────────┘  │
│  ┌──────────┐ ┌──────────┐ ┌───────────┐ ┌──────────────────┐  │
│  │Suppliers │ │ Purchase │ │ Purchase  │ │  JIT Reorder     │  │
│  │          │ │ Requests │ │  Orders   │ │  (Rules + Cron)  │  │
│  └──────────┘ └──────────┘ └───────────┘ └──────────────────┘  │
│  ┌──────────┐ ┌──────────┐ ┌───────────┐ ┌──────────────────┐  │
│  │  Sales   │ │  Returns │ │ Dashboard │ │  Notifications   │  │
│  │  (POS)   │ │          │ │  (Stats)  │ │  (Socket.IO)     │  │
│  └──────────┘ └──────────┘ └───────────┘ └──────────────────┘  │
│  ┌──────────┐ ┌──────────┐ ┌───────────┐                       │
│  │ Reports  │ │ Demand   │ │  Chatbot  │                       │
│  │          │ │ Heatmap  │ │   (AI)    │                       │
│  └──────────┘ └──────────┘ └───────────┘                       │
└────────────────────────┬────────────────────────────────────────┘
                         │ Mongoose ODM
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│                    MongoDB (Port 27017)                         │
│   users │ products │ categories │ suppliers │ stocktransactions  │
│   purchaserequests │ purchaseorders │ reorderrules │ sales      │
│   salereturns │ notifications │ demandrecords │ reordersuggestions│
└─────────────────────────────────────────────────────────────────┘
```

---

## User Roles

| Role | Pages | Key Capabilities |
|------|:-----:|------------------|
| **Admin** | 12 | Full system control — user / product / supplier CRUD, approve purchase requests, configure JIT reorder rules & suggestions, view reports & demand heatmap |
| **Stock Maintainer** | 9 | Record stock-in & stock-out, manage inventory, view transaction history, create purchase requests, view suppliers |
| **Purchasing Officer** | 8 | Create & manage purchase orders, handle purchase requests, supplier directory, stock overview, restocking center |
| **Supplier** | 5 | View assigned purchase orders, read-only inventory status, company profile management |
| **Cashier** | 6 | POS checkout with barcode scanning, daily sales dashboard, sales history, process sale returns |

---

## Prerequisites

| Requirement | Version |
|-------------|---------|
| ![Node.js](https://img.shields.io/badge/-Node.js-339933?style=flat-square&logo=nodedotjs&logoColor=white) | 18.0 or higher |
| ![MongoDB](https://img.shields.io/badge/-MongoDB-47A248?style=flat-square&logo=mongodb&logoColor=white) | 6.0+ (local or Atlas) |
| ![npm](https://img.shields.io/badge/-npm-CB3837?style=flat-square&logo=npm&logoColor=white) | 9.0 or higher |

---

## Installation

### 1. Clone the repository

```bash
git clone https://github.com/Kithmi1/JIT_Inventory_Management
cd JIT_Inventory_Management
```

### 2. Backend setup

```bash
cd JITMaster-backend
npm install
```

Create a `.env` file:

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

Seed the database with demo data:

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

Navigate to [http://localhost:3000](http://localhost:3000)

---

## Demo Credentials

| Role | Email | Password |
|:-----|:------|:---------|
| ![Admin](https://img.shields.io/badge/-Admin-DC2626?style=flat-square) | `admin@jitmaster.com` | `Admin@123` |
| ![Stock](https://img.shields.io/badge/-Stock_Maintainer-2563EB?style=flat-square) | `stock@jitmaster.com` | `Stock@123` |
| ![Purchasing](https://img.shields.io/badge/-Purchasing_Officer-7C3AED?style=flat-square) | `purchasing@jitmaster.com` | `Purchase@123` |
| ![Supplier](https://img.shields.io/badge/-Supplier-059669?style=flat-square) | `supplier@jitmaster.com` | `Supplier@123` |
| ![Cashier](https://img.shields.io/badge/-Cashier-D97706?style=flat-square) | `cashier@jitmaster.com` | `Cashier@123` |

---

## Seed Data

The seeder (`npm run seed`) populates the database with a realistic **Sri Lankan supermarket** scenario:

| Collection | Count | Details |
|:-----------|------:|:--------|
| Users | 11 | 2 Admin, 2 Stock Maintainer, 2 Purchasing Officer, 3 Supplier, 2 Cashier |
| Categories | 13 | Rice & Grains, Spices, Vegetables, Fruits, Dairy, Beverages, Snacks, etc. |
| Products | 54 | Includes weight-based items (rice, spices, vegetables, meat, seafood) |
| Suppliers | 6 | With ratings, lead times, and payment terms |
| Stock Transactions | 25 | 16 stock-in, 9 stock-out |
| Purchase Requests | 5 | 2 approved, 3 pending review |
| Purchase Orders | 3 | Draft, confirmed, and shipped statuses |
| Reorder Rules | 8 | With auto-PR capability enabled on select items |
| Reorder Suggestions | 2 | White Sugar (critical), Wheat Flour (high priority) |
| Notifications | 6 | Low stock, out of stock, PR updates, system alerts |
| Demand Records | 9 | Historical demand patterns |

> **Test Scenarios:** White Sugar is out of stock (qty: 0), Wheat Flour has only 3 packs (reorder at 20), and PO-2026-0001 is shipped and ready to receive.

---

## API Documentation

Swagger docs available at [`http://localhost:3001/api/docs`](http://localhost:3001/api/docs) when the backend is running.

---

## Project Structure

```
JITMaster/
│
├── JITMaster-backend/                  # NestJS Backend (16 modules)
│   └── src/
│       ├── common/                     # Guards, decorators, enums, filters
│       ├── seed.ts                     # Database seeder
│       └── modules/
│           ├── auth/                   # JWT authentication
│           ├── users/                  # User management
│           ├── products/               # Product & category CRUD
│           ├── stock/                  # Stock-in / stock-out transactions
│           ├── suppliers/              # Supplier management
│           ├── purchase-requests/      # Purchase request lifecycle
│           ├── purchase-orders/        # Purchase order pipeline
│           ├── reorder/                # JIT reorder rules & cron engine
│           ├── sales/                  # POS sales processing
│           ├── sales-returns/          # Sale return handling
│           ├── notifications/          # Real-time WebSocket notifications
│           ├── dashboard/              # Role-specific stats aggregation
│           ├── demand-heatmap/         # Demand pattern analytics
│           ├── reports/                # Inventory & supplier reports
│           ├── email/                  # Email service
│           └── chatbot/                # AI inventory assistant
│
├── JITMaster-frontend/                 # Next.js Frontend (45+ pages)
│   ├── components/
│   │   ├── Layout.js                   # Main layout with sidebar
│   │   ├── Sidebar.js                  # Role-based navigation
│   │   ├── StatCard.js                 # Dashboard stat cards
│   │   ├── charts/                     # Recharts visualization components
│   │   ├── chatbot/                    # AI chatbot widget
│   │   ├── common/                     # Shared UI components
│   │   └── pos/                        # POS checkout components
│   ├── hooks/                          # Custom React hooks
│   ├── lib/                            # API client, auth helpers
│   ├── store/                          # Zustand state management
│   └── pages/
│       ├── login.js                    # Login
│       ├── register.js                 # Registration
│       ├── forgot-password.js          # Password recovery
│       ├── admin/                      # 12 pages (dashboard, users, products,
│       │                               #   suppliers, purchase-requests, purchase-
│       │                               #   orders, reorder-rules, reorder-suggestions,
│       │                               #   reports, demand-heatmap, notifications,
│       │                               #   settings)
│       ├── stock-maintainer/           # 9 pages (dashboard, stock-in, stock-out,
│       │                               #   inventory, history, purchase-requests,
│       │                               #   suppliers, notifications, settings)
│       ├── purchasing-officer/         # 8 pages (dashboard, stock-overview,
│       │                               #   purchase-requests, purchase-orders,
│       │                               #   suppliers, restocking, notifications,
│       │                               #   settings)
│       ├── supplier/                   # 5 pages (dashboard, inventory-status,
│       │                               #   purchase-orders, notifications, profile)
│       └── cashier/                    # 6 pages (pos, dashboard, sales,
│                                       #   returns, notifications, settings)
└── README.md
```

---

## Group Details

<table>
<tr>
<td>

**Group No:** IIT 12
**Course:** IIT 372-2 — Project II
**University:** Uva Wellassa University of Sri Lanka

</td>
</tr>
</table>

| Name | Index Number |
|:-----|:-------------|
| D.L.Ketipearachchi | `UWU/IIT/22/028` |
| G.M.G.Madushanka | `UWU/IIT/22/035` |
| D.M.S.I.Dissanayake | `UWU/IIT/22/070` |
| D.M.M.K.Premalal | `UWU/IIT/22/082` |

**Supervisor:** Ms. C.S.D. Ellepola
**Co-supervisor:** Ms. R.W.V.N.D.Rajapaksha

---

<div align="center">

Built with [![NestJS](https://img.shields.io/badge/-NestJS-E0234E?style=flat-square&logo=nestjs&logoColor=white)](https://nestjs.com/) [![Next.js](https://img.shields.io/badge/-Next.js-000?style=flat-square&logo=nextdotjs&logoColor=white)](https://nextjs.org/) [![MongoDB](https://img.shields.io/badge/-MongoDB-47A248?style=flat-square&logo=mongodb&logoColor=white)](https://www.mongodb.com/) [![Tailwind](https://img.shields.io/badge/-Tailwind-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)

</div>
