# The Grand Spice — Full-Stack Restaurant ERP Enterprise System

A modern, production-grade Restaurant ERP (Enterprise Resource Planning) full-stack application built from scratch with a clean MERN-style architecture (React 18 + Vite + Tailwind CSS + Node.js + Express + Mongoose/MongoDB).

Every module, button, form, API, database calculation, inventory sync, and state machine transition is fully functional and connected end-to-end.

---

## 🌟 Key Features & Capabilities

1. **Role-Based Access Control (RBAC)**:
   - 8 Distinct Staff Roles enforced both on backend middleware and frontend navigation:
     - **Super Admin**: Full system control, user management, audit logs, configuration.
     - **Restaurant Manager**: Operations, table layouts, menu, staff, and analytical oversight.
     - **Cashier**: POS terminal, order payments, invoicing, cash register.
     - **Waiter**: Floor plan, table assignments, order taking, reservation seating.
     - **Chef**: Kitchen Display System (KDS) queue, preparation timers, recipe catalog.
     - **Inventory Manager**: Stock tracking, manual adjustments, suppliers, purchase orders.
     - **Accountant**: Operating expenses, daily sales summaries, profit & loss statements.
     - **HR / Staff Manager**: Employee directory, daily attendance check-in/out, shifts.
   - Built-in **1-Click Demo Role Switcher** in the top navigation header for instantaneous permission testing during evaluation.

2. **Operations & Floor Plan**:
   - Visual floor plan divided into dining sections: *Main Hall*, *Terrace*, *VIP Lounge*, and *Bar & Lounge*.
   - Live table states: `Available`, `Occupied`, `Reserved`, `Cleaning`, `Maintenance`.
   - Creating a dine-in order automatically transitions table `Available` → `Occupied`.
   - Settling bill automatically frees table `Occupied` → `Available`.

3. **POS Terminal & Order Queue**:
   - Fast-touch category filters, menu search, and dietary pure-veg filter.
   - Real-time cart calculations with discounts (percentage/flat), configurable tax rates, and subtotal/total calculation recalculated and validated server-side.
   - Supports *Dine-in*, *Takeaway*, and *Delivery* order types.
   - Direct *Send to Kitchen* dispatch or *Quick Pay & Bill* checkout.

4. **Kitchen Display System (KDS)**:
   - Live order ticket queue in FIFO order with color-coded elapsed prep timers.
   - Chefs advance status: `Pending` → `Preparing` → `Ready`.
   - Two-way sync with POS and Waiter screens.

5. **Recipe-Driven Inventory Deduction**:
   - Every menu item is mapped to a recipe with precise raw ingredients (e.g. 250g Basmati Rice, 200g Chicken, 30ml Oil).
   - When an order is completed/paid, raw materials are **automatically deducted from inventory** and logged in an immutable `InventoryTransaction` audit trail!
   - Safety thresholds trigger automatic `LOW_STOCK` system alerts when stock falls below minimum levels.

6. **Procurement & Goods Receipt Workflow**:
   - Supplier vendor profiles with contact details and outstanding balances.
   - Purchase order lifecycle (`Draft`, `Ordered`, `Received`).
   - When a purchase order is marked **Received**, inventory stock is **automatically incremented** and logged!

7. **Billing & Receipts**:
   - Generates unique invoice numbers (e.g. `INV-2026-00001`).
   - Supports Cash, Card, UPI, and Split payments.
   - Formatted printable customer receipts displaying restaurant GST, address, and itemized breakdown.

8. **Reservations with Conflict Prevention**:
   - Books tables with customer contact and party size.
   - Automatically prevents double-booking the same table for overlapping time slots.
   - Marking guest as `Seated` immediately locks table as `Occupied`.

9. **Financial Statements & Reports**:
   - Sales report with daily/weekly/monthly breakdown.
   - Product performance ranking dishes by volume and revenue contribution.
   - Inventory valuation report calculating total current stock value ($).
   - Comprehensive **Profit & Loss (P&L)** statement calculating Gross Revenue - Estimated Raw Food Cost (COGS) - Total Operating Expenses = **Net Operating Profit**.
   - One-click CSV export.

---

## 👥 Demo Staff Credentials (All 8 Roles)

Every role uses the password: `password123`

| Role | Email | Name | Primary Capabilities |
|---|---|---|---|
| **Super Admin** | `admin@restaurant.com` | Alexander Wright | Universal Access, Settings, Audit Logs, Users |
| **Restaurant Manager** | `manager@restaurant.com` | Elena Rostova | Tables, Menu, Staff, Orders, Operations |
| **Cashier** | `cashier@restaurant.com` | Marcus Chen | POS Terminal, Invoicing, Billing Ledger |
| **Waiter** | `waiter@restaurant.com` | Sophia Miller | POS, Floor Tables, Seating Reservations |
| **Chef** | `chef@restaurant.com` | Chef Antonio Rossi | Kitchen KDS, Recipes, Menu Availability |
| **Inventory Manager** | `inventory@restaurant.com` | David Kumar | Stock In/Out, Suppliers, Purchase Orders |
| **Accountant** | `accountant@restaurant.com` | Rachel Green | Expenses, Sales Reports, P&L Statements |
| **HR/Staff Manager** | `hr@restaurant.com` | Hannah Abbott | Employee Records, Daily Attendance, Clock-in |

*(Tip: In the web app header, click the **"Role: [Role Name]"** badge at any time to instantly switch profiles with a single click without logging out!)*

---

## 🚀 Quick Start & Installation

### Prerequisites
- Node.js (v18 or newer)
- npm

### 1. Database Setup
The backend incorporates a **Dual-Mode MongoDB Connector**:
- If `MONGODB_URI` is specified in `backend/.env`, it will connect to your local or MongoDB Atlas database.
- If `MONGODB_URI` is not specified, it **automatically launches an embedded `MongoMemoryServer`** with zero installation or configuration required!

### 2. Run Backend API
```bash
cd backend
npm start
```
*The backend starts at `http://localhost:5055` and automatically populates the full demo database on first boot.*

### 3. Run Frontend Application
In a separate terminal window:
```bash
cd frontend
npm run dev
```
*The frontend starts at `http://localhost:5173`.*

---

## 🧪 Automated End-to-End Workflow Verification

An automated integration test script (`test-workflows.js`) is included to verify all core workflows against the live backend API.

To run the automated tests:
```bash
cd backend
npm run test:workflows
```

### Verified Test Workflows:
1. **RBAC Security Test**: Authenticates all 8 roles and verifies HTTP 403 Forbidden on unauthorized operations.
2. **Workflow 1 (Full Dining Cycle)**:
   - Verifies starting ingredient stock.
   - Waiter creates an order for Table T-03 (Table becomes `Occupied`).
   - Chef transitions ticket: `Pending` → `Preparing` → `Ready`.
   - Cashier settles bill and generates Invoice (Order becomes `Completed`).
   - Verifies Table T-03 returns to `Available`.
   - Verifies raw ingredients were automatically deducted according to the exact recipe!
3. **Workflow 2 (Procurement Restocking)**:
   - Inventory manager issues Purchase Order for low-stock ingredient.
   - Marks PO as `Received`.
   - Verifies stock is immediately incremented by the PO quantity and an `InventoryTransaction` is created.
4. **Workflow 3 (Reservation Seating)**:
   - Books a reservation for a dining table.
   - Waiter marks guest `Seated` (Table becomes `Occupied`).
   - Reservation completed (Table returns to `Available`).
5. **Financial Reports**:
   - Verifies live Sales Report and Profit & Loss calculations.

---

## 📁 Architecture Overview

```
restaurant-erp/
├── backend/
│   ├── config/db.js                 # Dual-mode MongoDB connector
│   ├── controllers/                 # 20 Business logic controllers
│   ├── middleware/                  # JWT auth, RBAC authorization, error handler
│   ├── models/                      # 19 Mongoose schemas with indexes
│   ├── routes/                      # 20 Express REST route modules
│   ├── seed/                        # Complete realistic demo dataset
│   ├── tests/test-workflows.js      # Automated end-to-end integration test runner
│   ├── server.js                    # Core API entry point (Port 5055)
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── common/              # Reusable UI widgets (StatCard, Modal, Badge, EmptyState)
│   │   │   └── layout/              # Sidebar, Navbar, MainLayout, ProtectedRoute
│   │   ├── context/                 # AuthContext (with Demo switcher), RestaurantContext, NotificationContext
│   │   ├── pages/                   # 19 Full-featured interactive ERP pages
│   │   ├── services/api.js          # Axios client with JWT interceptor
│   │   ├── App.jsx                  # React Router routes and permission guards
│   │   └── index.css                # Tailwind directives & ERP styling
│   ├── vite.config.js
│   ├── tailwind.config.js
│   └── package.json
│
├── package.json                     # Root monorepo scripts
└── README.md
```

---

## 🚢 Deployment Preparation

- **Backend**: Ready for Render, Railway, Heroku, or AWS EC2. Configure `PORT`, `NODE_ENV=production`, `JWT_SECRET`, and `MONGODB_URI` (pointing to MongoDB Atlas).
- **Frontend**: Ready for Vercel, Netlify, or AWS S3/CloudFront. Set `VITE_API_URL` to your production backend URL and run `npm run build`.
---

## 🐳 Docker & Container Deployment

Run the full stack (MongoDB + Backend API) using Docker Compose:

```bash
JWT_SECRET=your_secure_secret docker compose up -d --build
```

## ✅ Unit Testing & Verification

Run backend syntax checks and unit tests:

```bash
cd backend
node --test tests/unit/*.test.js
```
