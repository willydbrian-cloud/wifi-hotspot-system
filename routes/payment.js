const express = require("express");
const db = require("../database/db");
const router = express.Router();

// 1. PIN Activation Core Engine
router.post("/verify-pin", async (req, res) => {
    const { pinCode, macAddress } = req.body;

    if (!pinCode || !macAddress) {
        return res.status(400).json({ success: false, error: "Missing Activation PIN or device identity." });
    }

    const numericPIN = parseInt(pinCode, 10);
    if (isNaN(numericPIN)) {
        return res.status(400).json({ success: false, error: "Invalid PIN format. Must be a number." });
    }

    try {
        // Fetch matching unspent voucher
        const [vouchers] = await db.execute(
            "SELECT * FROM vouchers WHERE pin_code = ?", 
            [numericPIN]
        );

        if (vouchers.length === 0) {
            return res.status(444).json({ success: false, error: "Activation PIN not found. Please double check it." });
        }

        const voucher = vouchers[0];

        if (voucher.status === 'Used') {
            return res.status(400).json({ success: false, error: "This PIN has already been used on another device." });
        }

        // Cross-reference payment amount to a package rate tier
        const [packages] = await db.execute("SELECT * FROM packages WHERE price = ? LIMIT 1", [voucher.amount]);
        
        if (packages.length === 0) {
            return res.status(400).json({ success: false, error: `PIN matches KES ${voucher.amount} value, but no active package maps to this rate.` });
        }

        const pkg = packages[0];
        const expiryTime = new Date();
        expiryTime.setHours(expiryTime.getHours() + pkg.duration_hours);

        // Consume the voucher PIN permanently
        await db.execute(
            "UPDATE vouchers SET status = 'Used', claimed_by_mac = ? WHERE pin_code = ?",
            [macAddress, numericPIN]
        );

        // Set or update active network runtime access values
        await db.execute(
            `INSERT INTO users (mac_address, phone, expiry_time, package_name, status) 
             VALUES (?, ?, ?, ?, 'Active') 
             ON DUPLICATE KEY UPDATE phone = ?, expiry_time = ?, package_name = ?, status = 'Active'`,
            [macAddress, voucher.associated_phone, expiryTime, pkg.name, voucher.associated_phone, expiryTime, pkg.name]
        );

        console.log(`📡 [RADIUS CONTROL] Unlocked MAC: ${macAddress} for ${pkg.name}. Expires: ${expiryTime.toLocaleString()}`);

        return res.json({ 
            success: true, 
            message: `Internet unlocked successfully! Plan: ${pkg.name}. Expiry: ${expiryTime.toLocaleString()}` 
        });

    } catch (err) {
        console.error("PIN engine crash log:", err);
        return res.status(500).json({ success: false, error: "Internal processing structural database error." });
    }
});

// 2. Client Portal Active Check Loop
router.get("/status/:mac", async (req, res) => {
    try {
        const [rows] = await db.execute(
            "SELECT status, expiry_time, package_name FROM users WHERE mac_address = ?",
            [req.params.mac]
        );
        
        if (rows.length > 0) {
            const user = rows[0];
            const now = new Date();
            const expiry = new Date(user.expiry_time);

            if (user.status === "Active" && expiry > now) {
                return res.json({ active: true, expiry: user.expiry_time, package: user.package_name });
            } else if (user.status === "Active") {
                await db.execute("UPDATE users SET status = 'Expired' WHERE mac_address = ?", [req.params.mac]);
            }
        }
        return res.json({ active: false });
    } catch (err) {
        return res.status(500).json({ error: err.message });
    }
});

// 3. Admin Center Monitoring Metrics Fetch
router.get("/admin/dashboard-data", async (req, res) => {
    try {
        const [activeUsers] = await db.execute(
            "SELECT mac_address, phone, expiry_time, package_name, status FROM users ORDER BY expiry_time DESC"
        );
        const [vouchers] = await db.execute(
            "SELECT pin_code, amount, associated_phone, status, created_at FROM vouchers ORDER BY created_at DESC LIMIT 50"
        );
        return res.json({ users: activeUsers, vouchers: vouchers });
    } catch (err) {
        return res.status(500).json({ error: err.message });
    }
});

// 4. M-Pesa API Webhook Emulator (Generates clean 6-digit numeric PINs instantly)
router.post("/simulate-mpesa-payment", async (req, res) => {
    const { phone, amount } = req.body;
    
    // Auto-generate a random numerical 6-digit value string between 100000 and 999999
    const randomGeneratedPIN = Math.floor(100000 + Math.random() * 900000);

    try {
        await db.execute(
            "INSERT INTO vouchers (pin_code, amount, associated_phone, status) VALUES (?, ?, ?, 'Unused')",
            [randomGeneratedPIN, amount, phone]
        );
        return res.json({ 
            success: true, 
            pin: randomGeneratedPIN,
            message: `M-Pesa payment captured. PIN generated: ${randomGeneratedPIN} sent via mock pipeline to ${phone}.` 
        });
    } catch (err) {
        return res.status(500).json({ error: err.message });
    }
});

module.exports = router;