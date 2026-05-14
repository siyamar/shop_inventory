-- =============================================
-- INVENTORY MANAGEMENT SYSTEM SCHEMA (NORMALIZED)
-- =============================================

-- 1. User Authentication
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(100) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  role ENUM('admin', 'user') DEFAULT 'user',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- 2. Master Tables
CREATE TABLE IF NOT EXISTS categories (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  description TEXT
);

CREATE TABLE IF NOT EXISTS units (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(50) NOT NULL,
  short_name VARCHAR(10)
);

CREATE TABLE IF NOT EXISTS customers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  phone VARCHAR(20),
  email VARCHAR(100),
  address TEXT
);

CREATE TABLE IF NOT EXISTS suppliers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  contact_person VARCHAR(100),
  phone VARCHAR(20),
  email VARCHAR(100),
  address TEXT
);

-- 3. Products Table
CREATE TABLE IF NOT EXISTS products (
  id INT AUTO_INCREMENT PRIMARY KEY, 
  product_name VARCHAR(255) NOT NULL,
  category_id INT,
  unit_id INT,
  brand VARCHAR(100),
  sku VARCHAR(50) UNIQUE,
  purchase_price DECIMAL(15,2) DEFAULT 0.00,
  sale_price DECIMAL(15,2) DEFAULT 0.00,
  status ENUM('active', 'inactive') DEFAULT 'active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL,
  FOREIGN KEY (unit_id) REFERENCES units(id) ON DELETE SET NULL,
  INDEX (sku),
  INDEX (product_name)
);

-- 4. Stock Table
CREATE TABLE IF NOT EXISTS stock (
  id INT AUTO_INCREMENT PRIMARY KEY,
  product_id INT UNIQUE,
  current_stock DECIMAL(15,2) DEFAULT 0.00,
  last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
);

-- 5. Sales Module (Header-Detail)
CREATE TABLE IF NOT EXISTS sales_head (
  id INT AUTO_INCREMENT PRIMARY KEY,
  invoice_no VARCHAR(50) UNIQUE NOT NULL,
  customer_id INT,
  user_id INT,
  total_amount DECIMAL(15,2) NOT NULL,
  discount DECIMAL(15,2) DEFAULT 0.00,
  tax_amount DECIMAL(15,2) DEFAULT 0.00,
  paid_amount DECIMAL(15,2) DEFAULT 0.00,
  due_amount DECIMAL(15,2) AS (total_amount - paid_amount - discount) VIRTUAL,
  payment_method ENUM('cash', 'card', 'mobile_banking') DEFAULT 'cash',
  sale_date DATE NOT NULL,
  note TEXT,
  FOREIGN KEY (customer_id) REFERENCES customers(id),
  FOREIGN KEY (user_id) REFERENCES users(id),
  INDEX (invoice_no),
  INDEX (sale_date)
);

CREATE TABLE IF NOT EXISTS sales_details (
  id INT AUTO_INCREMENT PRIMARY KEY,
  sale_id INT,
  product_id INT,
  quantity DECIMAL(15,2) NOT NULL,
  unit_price DECIMAL(15,2) NOT NULL,
  subtotal DECIMAL(15,2) AS (quantity * unit_price) VIRTUAL,
  FOREIGN KEY (sale_id) REFERENCES sales_head(id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id)
);

-- 6. Purchase Module (Header-Detail)
CREATE TABLE IF NOT EXISTS purchase_head (
  id INT AUTO_INCREMENT PRIMARY KEY,
  invoice_no VARCHAR(50) NOT NULL,
  supplier_id INT,
  user_id INT,
  total_amount DECIMAL(15,2) NOT NULL,
  discount DECIMAL(15,2) DEFAULT 0.00,
  paid_amount DECIMAL(15,2) DEFAULT 0.00,
  due_amount DECIMAL(15,2) AS (total_amount - paid_amount - discount) VIRTUAL,
  purchase_date DATE NOT NULL,
  note TEXT,
  FOREIGN KEY (supplier_id) REFERENCES suppliers(id),
  FOREIGN KEY (user_id) REFERENCES users(id),
  INDEX (invoice_no),
  INDEX (purchase_date)
);

CREATE TABLE IF NOT EXISTS purchase_details (
  id INT AUTO_INCREMENT PRIMARY KEY,
  purchase_id INT,
  product_id INT,
  quantity DECIMAL(15,2) NOT NULL,
  unit_cost DECIMAL(15,2) NOT NULL,
  subtotal DECIMAL(15,2) AS (quantity * unit_cost) VIRTUAL,
  FOREIGN KEY (purchase_id) REFERENCES purchase_head(id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id)
);

-- ============================================
-- DEFAULT USERS
-- Admin: admin@inventory.com / password
-- User:  user@inventory.com / user123
-- ============================================
INSERT INTO users (name, email, password, role) VALUES
('Admin User', 'admin@inventory.com', '$2a$10$BTN6UuLOgnvNWrY5WD9YGu9DWduMyOpnsqsJjiQIzXGKz6ZEWwq0a', 'admin'),
('General User', 'user@inventory.com', '$2a$10$JejzdQCaXbES2IEvLxVC2uwLWwTvtWGHxOmMOaZK1juSSYVMX5zxC', 'user')
ON DUPLICATE KEY UPDATE email = email;
