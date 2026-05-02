# 💎 Pankhudi Silver — Admin Panel

> Complete Admin Panel for Pankhudi Silver Jewellery E-commerce Website

## ✨ Features

| Module | Features |
|--------|----------|
| **Auth** | Secure login, JWT tokens (8h expiry), bcrypt password encryption |
| **Dashboard** | Stats, revenue chart, low stock alerts, recent orders, top products |
| **Products** | Add/Edit/Delete, image uploads (up to 5), search & filter, stock tracking |
| **Barcode** | Auto-generate from SKU, preview, SVG download, batch print |
| **Categories** | Add/Edit/Delete with product count protection |
| **Orders** | View, update status, cancel, generate printable invoice |
| **Customers** | Customer list, full detail view, order history |
| **Inventory** | Real-time stock tracking, in/out/adjust logs, low stock alerts |
| **Reports** | Sales by date range, top products, order status breakdown, charts |

## 🚀 Quick Start

### 1. Clone & Install
```bash
git clone <your-repo>
cd pankhudi-admin
npm install
```

### 2. Database Setup
```bash
# Create database and import schema
mysql -u root -p < database.sql
```

### 3. Environment Variables
```bash
cp .env.example .env
# Edit .env with your credentials
```

### 4. Run
```bash
npm start           # Production
npm run dev         # Development (nodemon)
```

Open: **http://localhost:3000/admin**

## 🔐 Default Login

| Field | Value |
|-------|-------|
| Email | admin@pankhudisilver.com |
| Password | Admin@123 |

## 📁 Project Structure

```
pankhudi-admin/
├── app.js                  # Entry point
├── database.sql            # Full schema + seed data
├── .env.example
├── config/
│   └── db.js               # MySQL connection pool
├── controllers/
│   ├── adminController.js  # Login, dashboard
│   ├── productController.js
│   └── otherControllers.js # Orders, categories, customers, inventory, reports
├── middleware/
│   ├── auth.js             # JWT auth & guest middleware
│   └── upload.js           # Multer configuration
├── routes/
│   └── index.js            # All route definitions
├── views/
│   ├── partials/           # header.ejs, footer.ejs
│   └── pages/              # login, dashboard, products, orders, etc.
└── public/
    ├── css/admin.css       # Full design system
    ├── js/admin.js         # Core JS utilities
    └── uploads/            # Uploaded product images
```

## 🛠️ Tech Stack

- **Backend**: Node.js + Express.js
- **Database**: MySQL 8+ (mysql2 driver)
- **Auth**: JWT (jsonwebtoken) + bcryptjs
- **Views**: EJS templates
- **UI**: Bootstrap 5 + Custom CSS (Cinzel + DM Sans fonts)
- **Charts**: Chart.js
- **Barcodes**: JsBarcode
- **Uploads**: Multer

## 📊 API Routes

```
GET    /admin/login
POST   /admin/login
GET    /admin/logout

GET    /admin/dashboard

GET    /admin/products
GET    /admin/products/add
POST   /admin/products/add
GET    /admin/products/edit/:id
POST   /admin/products/edit/:id
DELETE /admin/products/delete/:id
DELETE /admin/products/image/:imageId
GET    /admin/products/barcode

GET    /admin/categories
POST   /admin/categories
PUT    /admin/categories/:id
DELETE /admin/categories/:id

GET    /admin/orders
GET    /admin/orders/:id
POST   /admin/orders/:id/status
GET    /admin/orders/:id/invoice

GET    /admin/customers
GET    /admin/customers/:id

GET    /admin/inventory
POST   /admin/inventory/:id/stock

GET    /admin/reports
```

## 🎨 Design System

- **Primary**: `#1a1a2e` (Deep Navy)
- **Accent**: `#b8972a` (Antique Gold)
- **Background**: `#f9f7f2` (Warm Ivory)
- **Font Display**: Cinzel (serif, for headings)
- **Font Body**: DM Sans (for UI text)
