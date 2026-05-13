const express = require('express');
const router = express.Router();
const db = require('../config/db');
const multer = require('multer');
const path = require('path');
const crypto = require('crypto');

// --- Configure Multer for Assignment Submission ---
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'uploads/submissions');
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, 'SUB-' + uniqueSuffix + path.extname(file.originalname));
    }
});
const upload = multer({ storage: storage });

// GET /api/student/assignments/pending/:studentId
router.get('/pending/:studentId', async (req, res) => {
    try {
        const { studentId } = req.params;
        const sql = `
            SELECT a.*, c.title as course_title 
            FROM Assignment a 
            JOIN Course c ON a.course_id = c.course_id
            JOIN StudentEnrollment se ON a.course_id = se.course_id 
            LEFT JOIN Submission sub ON a.assignment_id = sub.assignment_id AND sub.student_id = ?
            WHERE se.student_id = ? 
              AND se.status = 'Active' 
              AND sub.submission_id IS NULL
            ORDER BY a.due_date ASC
        `;
        const [assignments] = await db.query(sql, [studentId, studentId]);
        res.json(assignments);
    } catch (err) {
        console.error('Error fetching pending assignments:', err);
        res.status(500).json({ message: 'Server error' });
    }
});

// POST /api/student/assignments/submit
router.post('/submit', upload.single('file'), async (req, res) => {
    try {
        const { assignment_id, student_id, student_name } = req.body;
        
        if (!req.file) {
            return res.status(400).json({ message: 'Assignment file is required.' });
        }
        
        // Ensure paths use forward slash for URLs
        const file_path = req.file.path.replace(/\\/g, '/');
        const submission_id = 'SBM' + crypto.randomBytes(4).toString('hex').toUpperCase();

        const sql = `
            INSERT INTO Submission (submission_id, assignment_id, student_id, student_name, file_path, submitted_date)
            VALUES (?, ?, ?, ?, ?, CURDATE())
        `;
        
        await db.query(sql, [submission_id, assignment_id, student_id, student_name, file_path]);

        res.status(201).json({ message: 'Assignment submitted successfully!' });
    } catch (err) {
        console.error('Error submitting assignment:', err);
        res.status(500).json({ message: 'Server error' });
    }
});

module.exports = router;
