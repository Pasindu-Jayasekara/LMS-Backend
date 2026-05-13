const express = require('express');
const router = express.Router();
const db = require('../config/db');
const multer = require('multer');
const path = require('path');

// --- Configure Multer for File Uploads ---
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'uploads/receipts');
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
    }
});
const upload = multer({ 
    storage: storage,
    limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
});

// --- 1. GET /api/payments/dues/:studentId ---
// Fetch active courses the student is enrolled in with their monthly fees
router.get('/dues/:studentId', async (req, res) => {
    try {
        const { studentId } = req.params;
        const sql = `
            SELECT c.course_id, c.title, c.monthly_fee 
            FROM Course c
            JOIN StudentEnrollment se ON se.course_id = c.course_id
            WHERE se.student_id = ? AND se.status = 'Active'
        `;
        const [rows] = await db.query(sql, [studentId]);
        res.json(rows);
    } catch (err) {
        console.error('Error fetching student dues:', err);
        res.status(500).json({ message: 'Server Error' });
    }
});

// --- 2. POST /api/payments/submit ---
// Submit a new manual payment receipt
router.post('/submit', upload.single('receipt'), async (req, res) => {
    try {
        const { student_id, course_id, payment_month, amount_paid } = req.body;
        
        if (!req.file) {
            return res.status(400).json({ message: 'Receipt file is required.' });
        }
        
        // Ensure paths use forward slash for URLs
        const receipt_url = req.file.path.replace(/\\/g, '/');

        const sql = `
            INSERT INTO Payment (student_id, course_id, payment_month, amount_paid, receipt_url, status)
            VALUES (?, ?, ?, ?, ?, 'Pending')
        `;
        
        await db.query(sql, [student_id, course_id, payment_month, amount_paid, receipt_url]);

        res.status(201).json({ message: 'Receipt submitted successfully and is pending approval.' });
    } catch (err) {
        console.error('Error submitting payment:', err);
        res.status(500).json({ message: 'Server Error' });
    }
});

// --- 3. GET /api/payments/history/:studentId ---
// Fetch student's submitted payment records
router.get('/history/:studentId', async (req, res) => {
    try {
        const { studentId } = req.params;
        const sql = `
            SELECT p.payment_id, p.payment_month, p.amount_paid, p.status, p.submitted_at, 
                   c.title AS course_title
            FROM Payment p
            JOIN Course c ON p.course_id = c.course_id
            WHERE p.student_id = ?
            ORDER BY p.submitted_at DESC
        `;
        const [rows] = await db.query(sql, [studentId]);
        res.json(rows);
    } catch (err) {
        console.error('Error fetching payment history:', err);
        res.status(500).json({ message: 'Server Error' });
    }
});

module.exports = router;
