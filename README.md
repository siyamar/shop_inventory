# Eon Inventory - Inventory Management System

A full-stack inventory management web application built with **React.js**, **Node.js/Express**, and **MySQL**.

---

## 🗂️ Project Structure

```
inventory/
├── backend/                  # Node.js + Express API
│   ├── config/
│   │   ├── db.js             # MySQL connection pool
│   │   └── database.sql      # SQL schema (run in phpMyAdmin)
│   ├── middleware/
│   │   └── auth.js           # JWT auth middleware
│   ├── routes/
│   │   ├── auth.js           # Login / Register
│   │   ├── products.js       # Product CRUD
│   │   ├── purchases.js      # Purchase management
│   │   ├── sales.js          # Sales management
│   │   └── dashboard.js      # Stats & stock summary
│   ├── .env                  # Environment variables
│   ├── server.js             # Express server entry
│   └── package.json
│
└── frontend/                 # React + Vite + Tailwind
    └── src/
        ├── api/
        │   └── axios.js      # Axios instance + JWT interceptor
        ├── components/
        │   ├── Header.jsx
        │   ├── Layout.jsx
        │   ├── ProtectedRoute.jsx
        │   └── Sidebar.jsx
        ├── context/
        │   └── AuthContext.jsx
        ├── pages/
        │   ├── Login.jsx
        │   ├── Dashboard.jsx
        │   ├── Products.jsx
        │   ├── Purchases.jsx
        │   ├── Sales.jsx
        │   └── Stock.jsx
        ├── App.jsx
        ├── main.jsx
        └── index.css
```

---

## ⚙️ Setup Instructions

### Step 1 — Database Setup (phpMyAdmin)

1. Open **phpMyAdmin** → `http://localhost/phpmyadmin`
2. Click **Import** tab
3. Select the file: `backend/config/database.sql`
4. Click **Go** to execute

This creates the `inventory_db` database with all 4 tables and a default admin user.

### Step 2 — Backend Setup

```bash
cd backend
# Edit .env if your MySQL password is set
npm install
npm run dev
```

Server runs on: **http://localhost:5000**

### Step 3 — Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

App runs on: **http://localhost:5173**

---

## 🔐 Default Login Credentials

| Field    | Value                    |
|----------|--------------------------|
| Email    | `admin@inventory.com`    |
| Password | `password`               |

---

## 🔧 Environment Variables (`backend/.env`)

```env
PORT=5000
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=          # ← set your MySQL password here if any
DB_NAME=inventory_db
JWT_SECRET=inventory_secret_key_2024_secure
JWT_EXPIRES_IN=24h
```

---

## ✨ Features

| Feature | Details |
|---|---|
| 🔐 Authentication | JWT login with protected routes |
| 📦 Products | Full CRUD with category, SKU, unit, pricing |
| 🛒 Purchases | Auto-increases stock on purchase |
| 📈 Sales | Auto-decreases stock, insufficient stock protection |
| 📊 Dashboard | Charts, revenue stats, top products, recent sales |
| ⚠️ Stock Alerts | Low stock / out of stock visual indicators |
| 🎨 UI | Tailwind CSS, Recharts, glassmorphism login |

---

## 🗄️ Database Tables

| Table | Description |
|---|---|
| `users` | Admin accounts with bcrypt password |
| `products` | Product catalogue with stock tracking |
| `purchases` | Supplier purchase records |
| `sales` | Customer sale records |

---

## 🚀 API Endpoints

### Auth
- `POST /api/auth/login` — Login
- `POST /api/auth/register` — Register

### Products
- `GET    /api/products` — List all
- `POST   /api/products` — Create
- `PUT    /api/products/:id` — Update
- `DELETE /api/products/:id` — Delete

### Purchases
- `GET    /api/purchases` — List all
- `POST   /api/purchases` — Create (increases stock)
- `DELETE /api/purchases/:id` — Delete (reverts stock)

### Sales
- `GET    /api/sales` — List all
- `POST   /api/sales` — Create (decreases stock)
- `DELETE /api/sales/:id` — Delete (reverts stock)

### Dashboard
- `GET /api/dashboard/summary` — Full stats + charts data
- `GET /api/dashboard/stock` — Stock inventory list
