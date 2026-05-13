const express = require('express');
const router = express.Router();
const db = require('../config/db');
const multer = require('multer');
const path = require('path');

const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, 'uploads/'),
    filename: (req, file, cb) => cb(null, Date.now() + path.extname(file.originalname))
});
const upload = multer({ storage });

// Helper to generate IDs
const generateId = (prefix) => {
    return `${prefix}${Math.floor(1000 + Math.random() * 9000)}`;
};

// 1. GET /api/classroom/:courseId/:grade/details: Fetch basic course info
router.get('/:courseId/:grade/details', async (req, res) => {
    try {
        const { courseId, grade } = req.params;
        const sql = `SELECT title, course_id FROM Course WHERE course_id = ?`;
        const [rows] = await db.query(sql, [courseId]);

        if (rows.length === 0) {
            return res.status(404).json({ message: "Course not found" });
        }
        res.json({ ...rows[0], grade });
    } catch (err) {
        console.error("Error fetching classroom details:", err);
        res.status(500).json({ message: "Server error fetching details" });
    }
});

// 2. GET /api/classroom/:courseId/:grade/classes: Fetch all scheduled classes
router.get('/:courseId/:grade/classes', async (req, res) => {
    try {
        const { courseId, grade } = req.params;
        const sql = `SELECT * FROM classsession WHERE course_id = ? AND grade = ? ORDER BY session_date DESC`;
        const [rows] = await db.query(sql, [courseId, grade]);
        res.json(rows);
    } catch (err) {
        console.error("Error fetching classes:", err);
        res.status(500).json({ message: "Server error fetching classes" });
    }
});

// 3. POST /api/classroom/classes/add: Add a new class session
router.post('/classes/add', async (req, res) => {
    try {
        const { course_id, grade, topic, session_date, session_time, link_or_venue } = req.body;

        if (!course_id || !grade || !topic || !session_date || !session_time || !link_or_venue) {
            return res.status(400).json({ message: "All fields are required" });
        }

        const sessionId = generateId('CS');
        // 'venue' is the existing required column, we populate it with link_or_venue too to avoid constraint errors if any
        const sql = `INSERT INTO classsession (session_id, course_id, grade, topic, session_date, session_time, link_or_venue, venue) 
                     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`;
        await db.query(sql, [sessionId, course_id, grade, topic, session_date, session_time, link_or_venue, link_or_venue]);

        res.json({ message: "Class session added successfully!" });
    } catch (err) {
        console.error("Error adding class:", err);
        res.status(500).json({ message: "Server error adding class" });
    }
});

// 4. GET /api/classroom/:courseId/:grade/assignments: Fetch all assignments
router.get('/:courseId/:grade/assignments', async (req, res) => {
    try {
        const { courseId, grade } = req.params;
        const sql = `SELECT * FROM assignment WHERE course_id = ? AND grade = ? ORDER BY due_date ASC`;
        const [rows] = await db.query(sql, [courseId, grade]);
        res.json(rows);
    } catch (err) {
        console.error("Error fetching assignments:", err);
        res.status(500).json({ message: "Server error fetching assignments" });
    }
});

// 5. POST /api/classroom/assignments/add: Add a new assignment
router.post('/assignments/add', upload.single('file'), async (req, res) => {
    try {
        const { course_id, grade, title, description, due_date } = req.body;
        const file_path = req.file ? `/uploads/${req.file.filename}` : null;

        if (!course_id || !grade || !title || !due_date) {
            return res.status(400).json({ message: "Required fields missing" });
        }

        const assignmentId = generateId('ASG');
        const sql = `INSERT INTO assignment (assignment_id, course_id, grade, title, description, due_date, file_path) 
                     VALUES (?, ?, ?, ?, ?, ?, ?)`;
        await db.query(sql, [assignmentId, course_id, grade, title, description, due_date, file_path]);

        res.json({ message: "Assignment created successfully!" });
    } catch (err) {
        console.error("Error adding assignment:", err);
        res.status(500).json({ message: "Server error adding assignment" });
    }
});

module.exports = router;
