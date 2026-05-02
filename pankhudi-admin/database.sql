CREATE DATABASE IF NOT EXISTS pankhudi_silver CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE pankhudi_silver;

-- Admins Table
CREATE TABLE IF NOT EXISTS admins (
  id INT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  role ENUM('superadmin', 'admin', 'staff') DEFAULT 'admin',
  is_active TINYINT(1) DEFAULT 1,
  last_login DATETIME,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Categories Table
CREATE TABLE IF NOT EXISTS categories (
  id INT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(100) NOT NULL,
  slug VARCHAR(120) UNIQUE NOT NULL,
  description TEXT,
  image VARCHAR(255),
  is_active TINYINT(1) DEFAULT 1,
  sort_order INT DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Products Table
CREATE TABLE IF NOT EXISTS products (
  id INT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(255) NOT NULL,
  sku VARCHAR(100) UNIQUE NOT NULL,
  barcode VARCHAR(100),
  category_id INT,
  description TEXT,
  price DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  discount_price DECIMAL(10,2) DEFAULT NULL,
  stock INT NOT NULL DEFAULT 0,
  low_stock_threshold INT DEFAULT 5,
  weight DECIMAL(8,2) DEFAULT NULL COMMENT 'in grams',
  material VARCHAR(100),
  purity VARCHAR(50),
  is_active TINYINT(1) DEFAULT 1,
  is_featured TINYINT(1) DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL
);

-- Product Images Table
CREATE TABLE IF NOT EXISTS product_images (
  id INT PRIMARY KEY AUTO_INCREMENT,
  product_id INT NOT NULL,
  image_path VARCHAR(255) NOT NULL,
  is_primary TINYINT(1) DEFAULT 0,
  sort_order INT DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
);

-- Customers Table
CREATE TABLE IF NOT EXISTS customers (
  id INT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(150) NOT NULL,
  email VARCHAR(150) UNIQUE NOT NULL,
  phone VARCHAR(20),
  password VARCHAR(255),
  address TEXT,
  city VARCHAR(100),
  state VARCHAR(100),
  pincode VARCHAR(10),
  is_active TINYINT(1) DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Orders Table
CREATE TABLE IF NOT EXISTS orders (
  id INT PRIMARY KEY AUTO_INCREMENT,
  order_number VARCHAR(50) UNIQUE NOT NULL,
  customer_id INT,
  customer_name VARCHAR(150) NOT NULL,
  customer_email VARCHAR(150) NOT NULL,
  customer_phone VARCHAR(20),
  shipping_address TEXT NOT NULL,
  shipping_city VARCHAR(100),
  shipping_state VARCHAR(100),
  shipping_pincode VARCHAR(10),
  subtotal DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  discount DECIMAL(10,2) DEFAULT 0.00,
  shipping_charge DECIMAL(10,2) DEFAULT 0.00,
  tax DECIMAL(10,2) DEFAULT 0.00,
  total DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  payment_method ENUM('cod', 'online', 'upi') DEFAULT 'cod',
  payment_status ENUM('pending', 'paid', 'failed', 'refunded') DEFAULT 'pending',
  order_status ENUM('pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'returned') DEFAULT 'pending',
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE SET NULL
);

-- Order Items Table
CREATE TABLE IF NOT EXISTS order_items (
  id INT PRIMARY KEY AUTO_INCREMENT,
  order_id INT NOT NULL,
  product_id INT,
  product_name VARCHAR(255) NOT NULL,
  product_sku VARCHAR(100),
  price DECIMAL(10,2) NOT NULL,
  quantity INT NOT NULL DEFAULT 1,
  subtotal DECIMAL(10,2) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL
);

-- Inventory Logs Table
CREATE TABLE IF NOT EXISTS inventory_logs (
  id INT PRIMARY KEY AUTO_INCREMENT,
  product_id INT NOT NULL,
  type ENUM('in', 'out', 'adjustment') NOT NULL,
  quantity INT NOT NULL,
  previous_stock INT NOT NULL,
  new_stock INT NOT NULL,
  reference VARCHAR(100),
  notes TEXT,
  admin_id INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
  FOREIGN KEY (admin_id) REFERENCES admins(id) ON DELETE SET NULL
);

-- ============================================================
-- Seed Data
-- ============================================================

-- Default Admin (password: Admin@123)
INSERT INTO admins (name, email, password, role) VALUES
('Super Admin', 'admin@pankhudisilver.com', '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQyCQ7wX9UR4e5gJJQJ7YHy3a', 'superadmin');

-- Default Categories
INSERT INTO categories (name, slug, description, is_active) VALUES
('Rings', 'rings', 'Silver rings for all occasions', 1),
('Necklaces', 'necklaces', 'Elegant silver necklaces and chains', 1),
('Earrings', 'earrings', 'Beautiful silver earrings', 1),
('Bangles & Bracelets', 'bangles-bracelets', 'Traditional and modern bangles', 1),
('Anklets', 'anklets', 'Delicate silver anklets', 1),
('Pendants', 'pendants', 'Silver pendants and charms', 1),
('Sets', 'sets', 'Matching jewellery sets', 1);

-- Sample Products
INSERT INTO products (name, sku, barcode, category_id, description, price, discount_price, stock, material, purity, is_active, is_featured) VALUES
('Sterling Silver Ring - Rose Design', 'PSR-001', '8901234567890', 1, 'Beautiful rose petal design sterling silver ring', 1299.00, 999.00, 50, 'Sterling Silver', '925', 1, 1),
('Silver Chain Necklace 18 inch', 'PSN-001', '8901234567891', 2, 'Delicate chain necklace perfect for daily wear', 2499.00, 1999.00, 30, 'Sterling Silver', '925', 1, 1),
('Jhumka Earrings Traditional', 'PSE-001', '8901234567892', 3, 'Traditional jhumka style silver earrings with intricate work', 899.00, NULL, 75, 'Sterling Silver', '925', 1, 0),
('Silver Bangle Set of 4', 'PSB-001', '8901234567893', 4, 'Set of 4 matching silver bangles', 3299.00, 2799.00, 20, 'Sterling Silver', '925', 1, 1),
('Payal Silver Anklet', 'PSA-001', '8901234567894', 5, 'Traditional silver payal with bells', 1599.00, 1299.00, 40, 'Sterling Silver', '925', 1, 0);

-- Sample Customers
INSERT INTO customers (name, email, phone, city, state, pincode) VALUES
('Priya Sharma', 'priya@example.com', '9876543210', 'Mumbai', 'Maharashtra', '400001'),
('Anita Patel', 'anita@example.com', '9876543211', 'Ahmedabad', 'Gujarat', '380001'),
('Deepa Joshi', 'deepa@example.com', '9876543212', 'Pune', 'Maharashtra', '411001');

-- Sample Orders
INSERT INTO orders (order_number, customer_id, customer_name, customer_email, customer_phone, shipping_address, shipping_city, shipping_state, shipping_pincode, subtotal, discount, shipping_charge, tax, total, payment_method, payment_status, order_status) VALUES
('ORD-2024-001', 1, 'Priya Sharma', 'priya@example.com', '9876543210', '123 Main Street, Andheri West', 'Mumbai', 'Maharashtra', '400053', 2998.00, 0.00, 0.00, 0.00, 2998.00, 'online', 'paid', 'delivered'),
('ORD-2024-002', 2, 'Anita Patel', 'anita@example.com', '9876543211', '456 Ring Road, Navrangpura', 'Ahmedabad', 'Gujarat', '380009', 1999.00, 0.00, 99.00, 0.00, 2098.00, 'cod', 'pending', 'processing'),
('ORD-2024-003', 3, 'Deepa Joshi', 'deepa@example.com', '9876543212', '789 Park Avenue, Koregaon Park', 'Pune', 'Maharashtra', '411001', 3299.00, 500.00, 0.00, 0.00, 2799.00, 'upi', 'paid', 'shipped');

INSERT INTO order_items (order_id, product_id, product_name, product_sku, price, quantity, subtotal) VALUES
(1, 1, 'Sterling Silver Ring - Rose Design', 'PSR-001', 999.00, 1, 999.00),
(1, 3, 'Jhumka Earrings Traditional', 'PSE-001', 899.00, 1, 899.00),
(1, 2, 'Silver Chain Necklace 18 inch', 'PSN-001', 1999.00, 1, 1999.00),
(2, 2, 'Silver Chain Necklace 18 inch', 'PSN-001', 1999.00, 1, 1999.00),
(3, 4, 'Silver Bangle Set of 4', 'PSB-001', 2799.00, 1, 2799.00);
