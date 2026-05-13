const express = require('express');
const router = express.Router();
const db = require('../config/db');

// 1. GET /available/:studentId
// Fetch ALL courses with the student's enrollment status via LEFT JOIN (no grade filter).
// Excludes courses where the student is already 'Active' — those live in "My Classroom".
router.get('/available/:studentId', async (req, res) => {
    try {
        const { studentId } = req.params;

        const sql = `
            SELECT c.*, 
                   t.first_name as teacher_name, 
                   t.last_name, 
                   se.status 
            FROM Course c 
            LEFT JOIN Teacher t ON c.teacher_id = t.teacher_id 
            LEFT JOIN StudentEnrollment se ON c.course_id = se.course_id AND se.student_id = ? 
            WHERE se.status IS NULL OR se.status = 'Pending'
        `;
        const [courses] = await db.query(sql, [studentId]);
        res.json(courses);
    } catch (err) {
        console.error('Error fetching available courses:', err);
        res.status(500).json({ message: 'Server error' });
    }
});

// 2. GET /my-courses/:studentId
// Fetch courses where this student's enrollment status is 'Active'
router.get('/my-courses/:studentId', async (req, res) => {
    try {
        const { studentId } = req.params;
        const sql = `
            SELECT c.course_id, c.title, c.description,
                   CONCAT(t.first_name, ' ', t.last_name) AS teacher_name,
                   se.enrollment_id, se.requested_at
            FROM studentenrollment se
            JOIN course c ON se.course_id = c.course_id
            LEFT JOIN teacher t ON c.teacher_id = t.teacher_id
            WHERE se.student_id = ? AND se.status = 'Active'
            ORDER BY c.title ASC
        `;
        const [courses] = await db.query(sql, [studentId]);
        res.json(courses);
    } catch (err) {
        console.error('Error fetching student courses:', err);
        res.status(500).json({ message: 'Server error' });
    }
});

// 3. POST /request-join
// Student requests to join a course — inserts 'Pending' enrollment record
router.post('/request-join', async (req, res) => {
    try {
        const { student_id, course_id } = req.body;
        if (!student_id || !course_id) {
            return res.status(400).json({ message: 'student_id and course_id are required' });
        }

        await db.query(
            'INSERT INTO studentenrollment (student_id, course_id, status) VALUES (?, ?, ?)',
            [student_id, course_id, 'Pending']
        );
        res.status(201).json({ message: 'Enrollment request sent successfully' });
    } catch (err) {
        // Handle duplicate entry gracefully
        if (err.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({ message: 'You have already requested to join this course' });
        }
        console.error('Error requesting enrollment:', err);
        res.status(500).json({ message: 'Server error' });
    }
});

module.exports = router;
