const express = require('express');
const router = express.Router();
const db = require('../config/db');
const bcrypt = require('bcryptjs');

// 1. GET /api/admin/profile/:admin_id
router.get('/profile/:admin_id', async (req, res) => {
    try {
        const { admin_id } = req.params;
        const [rows] = await db.query('SELECT first_name, last_name, email, contact FROM Admin WHERE admin_id = ?', [admin_id]);
        
        if (rows.length === 0) {
            return res.status(404).json({ message: 'Admin not found' });
        }
        
        res.json(rows[0]);
    } catch (error) {
        console.error("Error fetching admin profile:", error);
        res.status(500).json({ message: 'Server error' });
    }
});

// 2. PUT /api/admin/profile/update-info/:admin_id
router.put('/profile/update-info/:admin_id', async (req, res) => {
    try {
        const { admin_id } = req.params;
        const { full_name, email, contact } = req.body;
        
        // Split full name into first and last name
        const parts = (full_name || '').trim().split(' ');
        const first_name = parts[0] || '';
        const last_name = parts.slice(1).join(' ') || '';

        const sql = 'UPDATE Admin SET first_name = ?, last_name = ?, email = ?, contact = ? WHERE admin_id = ?';
        await db.query(sql, [first_name, last_name, email, contact, admin_id]);
        
        res.json({ message: 'Profile updated successfully' });
    } catch (error) {
        console.error("Error updating admin profile:", error);
        res.status(500).json({ message: 'Server error' });
    }
});

// 3. PUT /api/admin/profile/update-password/:admin_id
router.put('/profile/update-password/:admin_id', async (req, res) => {
    try {
        const { admin_id } = req.params;
        const { currentPassword, newPassword } = req.body;

        const [rows] = await db.query('SELECT password FROM Admin WHERE admin_id = ?', [admin_id]);
        if (rows.length === 0) {
            return res.status(404).json({ message: 'Admin not found' });
        }

        const user = rows[0];
        let isMatch = false;

        // Check if password matches (bcrypt or legacy plain-text)
        if (user.password.startsWith('$2a$') || user.password.startsWith('$2b$')) {
            isMatch = await bcrypt.compare(currentPassword, user.password);
        } else {
            isMatch = (currentPassword.trim() === user.password.trim());
        }

        if (!isMatch) {
            return res.status(401).json({ message: 'Invalid current password' });
        }

        // Hash new password and update
        const hashedPassword = await bcrypt.hash(newPassword, 10);
        await db.query('UPDATE Admin SET password = ? WHERE admin_id = ?', [hashedPassword, admin_id]);

        res.json({ message: 'Password updated successfully' });
    } catch (error) {
        console.error("Error updating admin password:", error);
        res.status(500).json({ message: 'Server error' });
    }
});

module.exports = router;
