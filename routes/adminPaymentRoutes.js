const express = require('express');
const router = express.Router();
const db = require('../config/db');

// --- 1. GET /api/admin/payments/pending ---
router.get('/pending', async (req, res) => {
    try {
        const sql = `
            SELECT p.payment_id, p.payment_month, p.amount_paid, p.receipt_url, p.submitted_at,
                   s.first_name, s.last_name, s.student_id,
                   c.title AS course_title
            FROM Payment p
            JOIN Student s ON p.student_id = s.student_id
            JOIN Course c ON p.course_id = c.course_id
            WHERE p.status = 'Pending'
            ORDER BY p.submitted_at ASC
        `;
        const [rows] = await db.query(sql);
        res.json(rows);
    } catch (err) {
        console.error('Error fetching pending payments:', err);
        res.status(500).json({ message: 'Server Error' });
    }
});

// --- 2. PUT /api/admin/payments/handle ---
router.put('/handle', async (req, res) => {
    try {
        const { payment_id, new_status } = req.body;
        
        if (!payment_id || !['Approved', 'Rejected'].includes(new_status)) {
            return res.status(400).json({ message: 'Invalid payload parameters' });
        }
        
        const sql = `UPDATE Payment SET status = ? WHERE payment_id = ?`;
        await db.query(sql, [new_status, payment_id]);
        
        res.json({ message: `Payment \${new_status} successfully.` });
    } catch (err) {
        console.error('Error handling payment:', err);
        res.status(500).json({ message: 'Server Error' });
    }
});

module.exports = router;
