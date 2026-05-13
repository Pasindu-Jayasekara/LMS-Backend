const express = require('express');
const router = express.Router();
const db = require('../config/db');

// 1. GET /available: Fetch all courses where teacher_id IS NULL (Available Courses)
router.get('/available', async (req, res) => {
    try {
        const sql = `SELECT * FROM Course WHERE teacher_id IS NULL OR teacher_id = ''`;
        const [rows] = await db.query(sql);
        res.json(rows);
    } catch (err) {
        console.error("Error fetching available courses:", err);
        res.status(500).json({ message: "Server error while fetching available courses." });
    }
});

// 2. GET /my-courses/:teacherId: Fetch courses where teacher_id matches
router.get('/my-courses/:teacherId', async (req, res) => {
    try {
        const { teacherId } = req.params;
        const sql = `SELECT * FROM Course WHERE teacher_id = ?`;
        const [rows] = await db.query(sql, [teacherId]);
        res.json(rows);
    } catch (err) {
        console.error("Error fetching teacher's courses:", err);
        res.status(500).json({ message: "Server error while fetching your courses." });
    }
});

// 2.5 GET /assigned/:teacherId: Alias for fetching assigned courses (per requirements)
router.get('/assigned/:teacherId', async (req, res) => {
    try {
        const { teacherId } = req.params;
        const sql = `SELECT * FROM Course WHERE teacher_id = ?`;
        const [rows] = await db.query(sql, [teacherId]);
        res.json(rows);
    } catch (err) {
        console.error("Error fetching assigned courses:", err);
        res.status(500).json({ message: "Server error while fetching assigned courses." });
    }
});

// 3. GET /schedule/:teacherId: Fetch all scheduled class sessions for a teacher
router.get('/schedule/:teacherId', async (req, res) => {
    try {
        const { teacherId } = req.params;
        const sql = `
            SELECT cs.*, c.title as course_title, cs.grade as course_grade 
            FROM classsession cs 
            JOIN Course c ON cs.course_id = c.course_id 
            WHERE c.teacher_id = ? 
            ORDER BY cs.session_date ASC, cs.session_time ASC
        `;
        const [rows] = await db.query(sql, [teacherId]);
        res.json(rows);
    } catch (err) {
        console.error("Error fetching teacher schedule:", err);
        res.status(500).json({ message: "Server error while fetching teacher schedule." });
    }
});

// 3. POST /enroll: Verify enrollment key and set teacher_id
router.post('/enroll', async (req, res) => {
    try {
        const { course_id, teacher_id, enrollment_key } = req.body;

        if (!course_id || !teacher_id || !enrollment_key) {
            return res.status(400).json({ message: "Missing required fields: course_id, teacher_id, or enrollment_key." });
        }

        // Check if the course exists and if the enrollment_key matches
        const checkSql = `SELECT enrollment_key, teacher_id FROM Course WHERE course_id = ?`;
        const [rows] = await db.query(checkSql, [course_id]);

        if (rows.length === 0) {
            return res.status(404).json({ message: "Course not found." });
        }

        const course = rows[0];

        // Proceed without the existing strict check.
        // We now allow taking over the class if the enrollment_key is correct.

        // Verify the enrollment key
        if (course.enrollment_key !== enrollment_key) {
            return res.status(401).json({ message: "Invalid Password. Please try again." });
        }

        // Keys match, assign the teacher
        const updateSql = `UPDATE Course SET teacher_id = ? WHERE course_id = ?`;
        await db.query(updateSql, [teacher_id, course_id]);

        res.json({ message: "Successfully enrolled in the course!" });
    } catch (err) {
        console.error("Error enrolling in course:", err);
        res.status(500).json({ message: "Server error during enrollment process." });
    }
});

// 3.5 POST /verify-key: Verify enrollment key before entering classroom
router.post('/verify-key', async (req, res) => {
    try {
        const { course_id, password } = req.body;
        
        const sql = `SELECT enrollment_key FROM Course WHERE course_id = ?`;
        const [rows] = await db.query(sql, [course_id]);

        if (rows.length === 0) {
            return res.status(404).json({ message: "Course not found." });
        }

        if (rows[0].enrollment_key !== password) {
            // Note: matching requirement to return 401 for incorrect password
            return res.status(401).json({ message: "Incorrect Course Password." });
        }

        res.json({ success: true, message: "Password verified successfully!" });
    } catch (err) {
        console.error("Error verifying course key:", err);
        res.status(500).json({ message: "Server error verifying password." });
    }
});

// 4. GET /dashboard-stats/:teacherId: Fetch teacher name + next 3 upcoming class sessions
router.get('/dashboard-stats/:teacherId', async (req, res) => {
    try {
        const { teacherId } = req.params;

        // Fetch teacher's first name
        const [[teacher]] = await db.query(
            `SELECT first_name FROM teacher WHERE teacher_id = ?`,
            [teacherId]
        );
        if (!teacher) return res.status(404).json({ message: "Teacher not found." });

        // Fetch next 3 upcoming sessions for this teacher (today and forward)
        const [upcomingClasses] = await db.query(
            `SELECT cs.session_id, cs.topic, cs.session_date, cs.session_time,
                    cs.class_type, cs.meeting_link, cs.venue,
                    c.title AS course_title, cs.grade
             FROM classsession cs
             JOIN Course c ON cs.course_id = c.course_id
             WHERE c.teacher_id = ? AND cs.session_date >= CURDATE()
             ORDER BY cs.session_date ASC, cs.session_time ASC
             LIMIT 15`,
            [teacherId]
        );

        res.json({ teacherName: teacher.first_name, upcomingClasses });
    } catch (err) {
        console.error("Error fetching dashboard stats:", err);
        res.status(500).json({ message: "Server error fetching dashboard stats." });
    }
});

// 5. GET /dashboard-assignments/:teacherId: Fetch latest 3 assignments for dashboard table
router.get('/dashboard-assignments/:teacherId', async (req, res) => {
    try {
        const { teacherId } = req.params;
        const [rows] = await db.query(
            `SELECT a.assignment_id, a.title, c.title AS subject, a.due_date,
                    (SELECT COUNT(*) FROM submission WHERE assignment_id = a.assignment_id) AS submitted,
                    (SELECT COUNT(*) FROM student WHERE grade = a.grade) AS total
             FROM assignment a
             JOIN course c ON a.course_id = c.course_id
             WHERE c.teacher_id = ?
             ORDER BY a.due_date DESC
             LIMIT 3`,
            [teacherId]
        );
        res.json(rows);
    } catch (err) {
        console.error("Error fetching dashboard assignments:", err);
        res.status(500).json({ message: "Server error fetching dashboard assignments." });
    }
});

// 6. GET /pending-requests/:teacherId: Fetch all Pending enrollment requests for this teacher's courses
router.get('/pending-requests/:teacherId', async (req, res) => {
    try {
        const { teacherId } = req.params;
        const sql = `
            SELECT se.enrollment_id, se.student_id, se.requested_at,
                   CONCAT(s.first_name, ' ', s.last_name) AS student_name,
                   c.title AS course_title, c.course_id
            FROM studentenrollment se
            JOIN student s ON se.student_id = s.student_id
            JOIN course c ON se.course_id = c.course_id
            WHERE c.teacher_id = ? AND se.status = 'Pending'
            ORDER BY se.requested_at ASC
        `;
        const [rows] = await db.query(sql, [teacherId]);
        res.json(rows);
    } catch (err) {
        console.error('Error fetching pending requests:', err);
        res.status(500).json({ message: 'Server error' });
    }
});

// 7. PUT /handle-request: Approve or Reject a student enrollment request
router.put('/handle-request', async (req, res) => {
    try {
        const { enrollment_id, new_status } = req.body;
        if (!enrollment_id || !['Active', 'Rejected'].includes(new_status)) {
            return res.status(400).json({ message: 'enrollment_id and valid new_status (Active/Rejected) are required' });
        }
        await db.query(
            'UPDATE studentenrollment SET status = ? WHERE enrollment_id = ?',
            [new_status, enrollment_id]
        );
        res.json({ message: `Enrollment ${new_status === 'Active' ? 'approved' : 'rejected'} successfully` });
    } catch (err) {
        console.error('Error handling enrollment request:', err);
        res.status(500).json({ message: 'Server error' });
    }
});

module.exports = router;
