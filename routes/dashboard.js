const express = require('express');
const router = express.Router();
const db = require('../config/db'); // Import the database connection

// GET /api/dashboard/student/classes
// Fetches today's or upcoming classes
router.get('/student/classes', async (req, res) => {
    try {
        const sql = `
            SELECT 
                cs.session_id, cs.session_date, cs.session_time, cs.venue, cs.meeting_link, cs.class_type, cs.link_or_venue,
                c.title AS course_title,
                t.first_name, t.last_name 
            FROM ClassSession cs
            JOIN Course c ON cs.course_id = c.course_id
            JOIN Teacher t ON c.teacher_id = t.teacher_id
            WHERE cs.session_date >= CURDATE()
            ORDER BY cs.session_date ASC, cs.session_time ASC
            LIMIT 10
        `;
        const [rows] = await db.query(sql);
        res.json(rows);
    } catch (err) {
        console.error("Error fetching classes:", err);
        res.status(500).json({ message: 'Server Error' });
    }
});

// GET /api/dashboard/student/assignments
// Fetches upcoming pending assignments
router.get('/student/assignments', async (req, res) => {
    try {
        const sql = `
            SELECT 
                a.assignment_id, a.title AS task_title, a.due_date,
                c.title AS course_title
            FROM Assignment a
            JOIN Course c ON a.course_id = c.course_id
            WHERE a.due_date >= CURDATE()
            ORDER BY a.due_date ASC
            LIMIT 3
        `;
        const [rows] = await db.query(sql);
        res.json(rows);
    } catch (err) {
        console.error("Error fetching assignments:", err);
        res.status(500).json({ message: 'Server Error' });
    }
});

module.exports = router;