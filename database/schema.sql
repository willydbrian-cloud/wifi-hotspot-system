CREATE DATABASE IF NOT EXISTS wifi_hotspot;
USE wifi_hotspot;

-- 1. Internet Package Definitions
CREATE TABLE IF NOT EXISTS packages (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(50) NOT NULL,
    price INT NOT NULL,
    duration_hours INT NOT NULL
);

-- Populating default pricing tiers
INSERT INTO packages (name, price, duration_hours) VALUES
('3 Hours Unlimited', 15, 3),
('5 Hours Unlimited', 20, 5),
('12 Hours', 30, 12),
('2 Days', 50, 48),
('Weekly', 175, 168),
('2 Weeks', 300, 336),
('Monthly', 700, 720)
ON DUPLICATE KEY UPDATE price=VALUES(price), duration_hours=VALUES(duration_hours);

-- 2. User Hardware Access Privilege Map
CREATE TABLE IF NOT EXISTS users (
    mac_address VARCHAR(17) PRIMARY KEY,
    phone VARCHAR(15),
    expiry_time DATETIME,
    package_name VARCHAR(50),
    status ENUM('Active', 'Expired') DEFAULT 'Expired'
);

-- 3. Refactored Smart 6-Digit Voucher Ledger
CREATE TABLE IF NOT EXISTS vouchers (
    pin_code INT PRIMARY KEY,              -- A clean 6-digit number (e.g., 582104)
    amount INT NOT NULL,                   -- Price paid/assigned
    associated_phone VARCHAR(15) NULL,     -- Populated if paid via M-Pesa callback
    status ENUM('Unused', 'Used') DEFAULT 'Unused',
    claimed_by_mac VARCHAR(17) NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);