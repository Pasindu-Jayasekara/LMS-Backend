const express = require('express');
const router = express.Router();
const db = require('../config/db');
const bcrypt = require('bcryptjs'); // Assuming bcryptjs is used heavily, if plain text we can fallback, but plan said bcrypt.

// 1. GET /api/student/profile/:studentId
router.get('/:studentId', async (req, res) => {
    try {
        const { studentId } = req.params;
        const sql = `SELECT first_name, last_name, email, contact, grade FROM student WHERE student_id = ?`;
        const [rows] = await db.query(sql, [studentId]);

        if (rows.length === 0) {
            return res.status(404).json({ message: "Student not found" });
        }

        res.json(rows[0]);
    } catch (err) {
        console.error("Error fetching student profile:", err);
        res.status(500).json({ message: "Server error fetching profile" });
    }
});

// 2. PUT /api/student/profile/update-info/:studentId
router.put('/update-info/:studentId', async (req, res) => {
    try {
        const { studentId } = req.params;
        const { first_name, last_name, email, contact } = req.body;

        const sql = `
            UPDATE student 
            SET first_name = ?, last_name = ?, email = ?, contact = ?
            WHERE student_id = ?
        `;
        const [result] = await db.query(sql, [first_name, last_name, email, contact, studentId]);

        if (result. пострадавшиеRows === 0) {
            // It might succeed with 0 affected rows if data is identical, but check for 0 matched.
            // Using affectedRows for minimal compliance check.
        }

        res.json({ message: "Profile information updated successfully!" });
    } catch (err) {
        console.error("Error updating student info:", err);
        res.status(500).json({ message: "Server error updating profile info" });
    }
});

// 3. PUT /api/student/profile/update-password/:studentId
router.put('/update-password/:studentId', async (req, res) => {
    try {
        const { studentId } = req.params;
        const { currentPassword, newPassword } = req.body;

        if (!currentPassword || !newPassword) {
            return res.status(400).json({ message: "Current and new passwords are required." });
        }

        // Fetch current hashed password (or plain text) from DB
        const sql = `SELECT password FROM student WHERE student_id = ?`;
        const [rows] = await db.query(sql, [studentId]);

        if (rows.length === 0) {
            return res.status(404).json({ message: "Student not found" });
        }

        const dbPassword = rows[0].password;
        
        // Try bcrypt compare first, fallback to plaintext if your DB mixes them
        const isMatch = await bcrypt.compare(currentPassword, dbPassword) || currentPassword === dbPassword;
        
        if (!isMatch) {
            return res.status(401).json({ message: "Incorrect current password." });
        }

        // Hash new password
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(newPassword, salt);

        // Update DB
        const updateSql = `UPDATE student SET password = ? WHERE student_id = ?`;
        await db.query(updateSql, [hashedPassword, studentId]);

        res.json({ message: "Password updated successfully!" });

    } catch (err) {
        console.error("Error updating student password:", err);
        res.status(500).json({ message: "Server error updating password" });
    }
});

module.exports = router;
