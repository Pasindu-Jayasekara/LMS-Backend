const express = require('express');
const router = express.Router();
const db = require('../config/db');
const bcrypt = require('bcryptjs');

// 1. GET /api/teacher/profile/:teacherId — Fetch teacher's personal details
router.get('/:teacherId', async (req, res) => {
    try {
        const { teacherId } = req.params;
        const [rows] = await db.query(
            'SELECT first_name, last_name, email, contact, specialization FROM teacher WHERE teacher_id = ?',
            [teacherId]
        );
        if (rows.length === 0) return res.status(404).json({ message: 'Teacher not found' });
        res.json(rows[0]);
    } catch (err) {
        console.error("Error fetching teacher profile:", err);
        res.status(500).json({ message: 'Server error' });
    }
});

// 2. PUT /api/teacher/profile/update-info/:teacherId — Update personal information
router.put('/update-info/:teacherId', async (req, res) => {
    try {
        const { teacherId } = req.params;
        const { first_name, last_name, email, contact, specialization } = req.body;

        const sql = `UPDATE teacher SET first_name = ?, last_name = ?, email = ?, contact = ?, specialization = ? WHERE teacher_id = ?`;
        await db.query(sql, [first_name, last_name, email, contact, specialization, teacherId]);

        res.json({ message: 'Profile updated successfully' });
    } catch (err) {
        console.error("Error updating teacher profile:", err);
        res.status(500).json({ message: 'Server error' });
    }
});

// 3. PUT /api/teacher/profile/update-password/:teacherId — Securely update password
router.put('/update-password/:teacherId', async (req, res) => {
    try {
        const { teacherId } = req.params;
        const { currentPassword, newPassword } = req.body;

        const [rows] = await db.query('SELECT password FROM teacher WHERE teacher_id = ?', [teacherId]);
        if (rows.length === 0) return res.status(404).json({ message: 'Teacher not found' });

        const storedPassword = rows[0].password;
        let isMatch = false;

        // Smart check: bcrypt hash vs plain-text legacy password
        if (storedPassword.startsWith('$2a$') || storedPassword.startsWith('$2b$')) {
            isMatch = await bcrypt.compare(currentPassword, storedPassword);
        } else {
            isMatch = (currentPassword.trim() === storedPassword.trim());
        }

        if (!isMatch) {
            return res.status(401).json({ message: 'Current password is incorrect' });
        }

        // Hash new password with bcrypt and save
        const hashedPassword = await bcrypt.hash(newPassword, 10);
        await db.query('UPDATE teacher SET password = ? WHERE teacher_id = ?', [hashedPassword, teacherId]);

        res.json({ message: 'Password updated successfully' });
    } catch (err) {
        console.error("Error updating teacher password:", err);
        res.status(500).json({ message: 'Server error' });
    }
});

module.exports = router;
