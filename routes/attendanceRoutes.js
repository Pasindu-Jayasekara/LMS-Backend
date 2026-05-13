const express = require('express');
const router = express.Router();
const db = require('../config/db');

// 1. GET: Fetch courses for dropdown
router.get('/courses', async (req, res) => {
    try {
        const sql = `SELECT course_id as id, title FROM Course ORDER BY title ASC`;
        const [rows] = await db.query(sql);
        res.json(rows);
    } catch (err) {
        console.error("Error fetching courses for attendance:", err);
        res.status(500).json({ message: "Server Error" });
    }
});

// 2. POST: Start Session
router.post('/start-session', async (req, res) => {
    try {
        const { course_id, grade } = req.body;
        
        if (!course_id || !grade) {
            return res.status(400).json({ message: "Course ID and Grade are required." });
        }

        // Dynamically create table if it doesn't exist
        const createTableSql = `
            CREATE TABLE IF NOT EXISTS AttendanceSession (
                session_id VARCHAR(50) PRIMARY KEY,
                course_id VARCHAR(50) NOT NULL,
                grade VARCHAR(50) NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `;
        await db.query(createTableSql);

        // Generate unique session ID
        const session_id = 'SESS' + Date.now().toString().slice(-6);

        // Insert new session
        const insertSql = `INSERT INTO AttendanceSession (session_id, course_id, grade) VALUES (?, ?, ?)`;
        await db.query(insertSql, [session_id, course_id, grade]);

        res.json({ session_id, message: "Session created successfully" });
    } catch (err) {
        console.error("Error starting attendance session:", err);
        res.status(500).json({ message: "Server Error" });
    }
});

// 3. GET: Live Feed (Dummy data or empty array for now)
router.get('/live-feed/:session_id', async (req, res) => {
    try {
        const { session_id } = req.params;
        // In the future, query an AttendanceRecord table. 
        // For now, return an empty array signaling no active scans.
        res.json([]);
    } catch (err) {
        console.error("Error fetching live feed:", err);
        res.status(500).json({ message: "Server Error" });
    }
});

module.exports = router;
