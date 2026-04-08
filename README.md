# Delivery Monitoring System

A full-stack, production-ready SaaS application for managing the entire lifecycle of deliveries, from order creation and inventory tracking to real-time shipment monitoring. Built with a Node.js/Express backend, PostgreSQL, and a modern React/Vite frontend using Tailwind CSS.

## 🌟 Key Features

### Order Management lifecycle
Follows a strict real-world order lifecycle:
- `pending` ➔ `confirmed` ➔ `shipped` ➔ `delivered` ➔ `completed`
- Orders automatically transition to `confirmed` after successful inventory validation and deduction.
- Creating a shipment for an order automatically moves the order to `shipped`.
- When all items in an order are fully `delivered`, the order intelligently marks itself as `completed`.
- Full support for real-world delivery addresses (Street, City, Pincode).

### Shipment Processing
- Supports both **Full** and **Partial** shipments out of the box.
- Dynamic 2-step shipment wizard:
  1. Select an active order.
  2. Input shipping quantities specifically bounded by what exactly is remaining to be shipped. 
- Shipment status checking: `pending` ➔ `dispatched` ➔ `in_transit` ➔ `delivered`.

### Strict Inventory Control
- Inventory amounts gracefully decrease **atomically** using database transactions the moment an order is confirmed.
- Automatic inventory distribution: Greedily deducts from the highest stocked warehouses first.
- Cancelling or deleting an active order automatically restores the stock back to the warehouse.
- Robust safety checks ensuring stock cannot physically drop below 0.

### Real-Time Event System
- Deeply integrated **Socket.IO** ensures active updates across all dashboard screens instantly.
- Events handled: `order_created`, `shipment_created`, `shipment_updated`, and `inventory_updated`.
- Frontend utilizes `react-toastify` to deliver these live updates directly to users.

### Relational Database Integrity
- Powered by strict **PostgreSQL CHECK constraints** limiting fields (like shipment status) to exact business-logic alignments.
- Full use of exact SQL relational paths. No random loose Object IDs!
- Database constraints heavily restrict inconsistent inputs such as negative shipments and invalid statuses. 

---

## 🏗️ Architecture & Tech Stack

### 💾 Backend (`/backend`)
- **Node.js & Express**: Modular scalable architecture strictly categorized into `controller ➔ service ➔ routes`.
- **Database**: PostgreSQL driven through the raw `pg` client wrapper utilizing connection pools and strict parameterized queries securing against SQL injection. (No ORMs used).
- **Authentication**: JWT via bcrypt payload hashing for secured Admin level dashboards.
- **Transactions**: Multi-table requests (like confirming an order and deducting inventory) are fully protected using `BEGIN`, `COMMIT`, and `ROLLBACK` syntax ensuring atomicity.

### 💻 Frontend (`/frontend`)
- **Framework**: Modern React using functional components + Hooks compiled through Vite.
- **Styling**: Tailwind CSS v4 powering a completely custom SaaS-ready UI kit (Modals, SelectBoxes, Buttons, Loader logic).
- **State & Data**: `AuthContext` to handle JWTs and `SocketContext` managing cross-component live WebSocket hook updates. Fetching resolved through customized `axios` interceptors.

---

## 🛠️ Project Structure

```text
├── backend/
│   ├── src/
│   │   ├── config/          # DB config and connection pools
│   │   ├── middleware/      # JWT auth, error handlers
│   │   ├── modules/         # Modular feature silos (auth, orders, shipments, etc.)
│   │   ├── services/        # Winston Logger, Socket.IO singleton instance
│   │   ├── app.js           # Express app setup and route bindings
│   │   └── server.js        # HTTP server, socket initiation, auto admin seeding
│   ├── .env                 # Database URL, JWT secret, ports
│   ├── seed.js              # Full live-DB entity creation script
│   └── reset_and_reseed.js  # Clean wipe and re-provision testing script
│
└── frontend/
    ├── src/
    │   ├── components/      # Reusable UI elements (Button, Input, Modal, Table)
    │   ├── context/         # AuthContext, SocketContext
    │   ├── pages/           # View layouts (Dashboard, Orders, Shipments, etc.)
    │   ├── utils/           # API instances (axios wrappers)
    │   └── App.jsx          # Protected route setups and Layout mappings
    └── index.css            # Tailwind configuration loading
```

---

## 🚀 Getting Started

Ensure you have **Node.js (v18+)** installed.

### 1. Database Setup
The backend requires a live PostgreSQL instance. Create a fresh PostgreSQL database.
Ensure you have the connection string ready (e.g., `postgresql://user:password@localhost:5432/dbname`).

### 2. Backend Setup
1. Open a terminal and navigate to the backend directory:
   ```bash
   cd backend
   ```
2. Install NodeJS dependencies:
   ```bash
   npm install
   ```
3. Set up environment variables:
   Ensure your `.env` file looks like this:
   ```env
   PORT=5000
   DATABASE_URL=your_postgresql_connection_string
   JWT_SECRET=super_secret_jwt_key
   ```
4. Start the development server:
   ```bash
   npm run dev
   ```
   *Note: On your very first boot, the backend automatically seeds a default Admin account (`admin@example.com` / `admin123`).*

### 3. Frontend Setup
1. Open a second terminal and navigate to the frontend directory:
   ```bash
   cd frontend
   ```
2. Install NodeJS dependencies:
   ```bash
   npm install
   ```
3. Start the Vite React app:
   ```bash
   npm run dev
   ```
4. Access the portal at [http://localhost:5173](http://localhost:5173).

---

## 🧪 Seeding Demo Data

A highly functional, realistic demo environment lets you immediately see the features instead of a blank UI.

In your `backend/` folder, run the automated resetting and data-generation script:
```bash
node reset_and_reseed.js
```
What this does:
1. Performs a safe database truncation (cleaning the board).
2. Generates ~30 Indian localized customer names, randomized real-world addresses, 6 distinct vendors and warehouse locations.
3. Randomly simulates 20 realistic orders checking inventory availability.
4. Simulates dispatching ~14 partial/full shipments.
5. Advances those generated shipments dynamically to various statuses (`in_transit`, `delivered`), ensuring linked orders complete properly. 

---

## 🔑 Default Credentials

If using the automatic database setup, the system creates the following administrator for dashboard access:

**Email**: `admin@example.com`
**Password**: `admin123`

---

## ✨ Design Overview

This project was intentionally styled bypassing strict component templates to instead map customized Tailwind configs capturing modern high-end UX paradigms. Notable elements include:
- Soft neutral UI foundations mapped over primary interactive branded hues.
- Re-used `Table` elements ensuring pagination logic and table searches are uniform across the app.
- Non-obtrusive `Modal` layouts specifically purposed to guide users clearly across multi-step processes securely (such as partial shipments selection tracking). 
