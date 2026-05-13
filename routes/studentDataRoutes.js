const express = require('express');
const router = express.Router();
const db = require('../config/db');

// 1. GET /classes/:studentId
// Fetch upcoming class sessions ONLY for courses where this student has Active enrollment
// Sessions are also filtered by the student's grade (e.g., 'Grade 12')
router.get('/classes/:studentId', async (req, res) => {
    try {
        const { studentId } = req.params;

        // Get the student's grade so we can filter class sessions by grade
        const [[student]] = await db.query(
            'SELECT grade FROM student WHERE student_id = ?', [studentId]
        );
        if (!student) return res.status(404).json({ message: 'Student not found' });

        const sql = `
            SELECT cs.session_id, cs.topic, cs.session_date, cs.session_time,
                   cs.class_type, cs.meeting_link, cs.venue, cs.grade AS session_grade,
                   c.title AS course_title, c.course_id
            FROM classsession cs
            JOIN course c ON cs.course_id = c.course_id
            JOIN studentenrollment se ON se.course_id = c.course_id
            WHERE se.student_id = ? 
              AND se.status = 'Active'
              AND cs.grade = ?
              AND cs.session_date >= CURDATE()
            ORDER BY cs.session_date ASC, cs.session_time ASC
        `;
        const [sessions] = await db.query(sql, [studentId, student.grade]);
        res.json({ sessions, studentGrade: student.grade });
    } catch (err) {
        console.error('Error fetching student classes:', err);
        res.status(500).json({ message: 'Server error' });
    }
});

// 1.5 GET /enrolled-courses/:studentId
// Fetch all active enrolled courses for a student
router.get('/enrolled-courses/:studentId', async (req, res) => {
    try {
        const { studentId } = req.params;
        const sql = `
            SELECT c.course_id, c.title, c.description
            FROM course c
            JOIN studentenrollment se ON se.course_id = c.course_id
            WHERE se.student_id = ? AND se.status = 'Active'
        `;
        const [courses] = await db.query(sql, [studentId]);
        res.json(courses);
    } catch (err) {
        console.error('Error fetching enrolled courses:', err);
        res.status(500).json({ message: 'Server error' });
    }
});


// 3. GET /classroom/:studentId/:courseId
// Fetch everything the student sees inside a specific course classroom:
//  - Course + teacher info
//  - Upcoming class sessions for the student's grade in this course
//  - Assignments for the student's grade in this course with submission status
router.get('/classroom/:studentId/:courseId', async (req, res) => {
    try {
        const { studentId, courseId } = req.params;

        // Verify the student is actively enrolled in this course
        const [[enrollment]] = await db.query(
            `SELECT se.status FROM studentenrollment se WHERE se.student_id = ? AND se.course_id = ?`,
            [studentId, courseId]
        );
        if (!enrollment || enrollment.status !== 'Active') {
            return res.status(403).json({ message: 'You are not enrolled in this course.' });
        }

        // Get student grade
        const [[student]] = await db.query(
            'SELECT grade, first_name, last_name FROM student WHERE student_id = ?', [studentId]
        );
        if (!student) return res.status(404).json({ message: 'Student not found' });

        // Get course + teacher details
        const [[course]] = await db.query(
            `SELECT c.course_id, c.title, c.description,
                    CONCAT(t.first_name, ' ', t.last_name) AS teacher_name,
                    t.specialization, t.email AS teacher_email
             FROM course c
             LEFT JOIN teacher t ON c.teacher_id = t.teacher_id
             WHERE c.course_id = ?`,
            [courseId]
        );

        // Upcoming class sessions for this course at the student's grade
        const [sessions] = await db.query(
            `SELECT session_id, topic, session_date, session_time,
                    class_type, meeting_link, venue, grade
             FROM classsession
             WHERE course_id = ? AND grade = ?
             ORDER BY session_date ASC, session_time ASC`,
            [courseId, student.grade]
        );

        // Assignments for this course at the student's grade, with submission status
        const [assignments] = await db.query(
            `SELECT a.assignment_id, a.title, a.due_date, a.description,
                    sub.submission_id, sub.file_path AS submitted_file,
                    sub.grade AS grade_value, sub.feedback,
                    CASE
                        WHEN sub.submission_id IS NULL THEN 'Pending'
                        WHEN sub.grade IS NULL OR sub.grade = 'Pending' THEN 'Submitted'
                        ELSE 'Graded'
                    END AS status
             FROM assignment a
             LEFT JOIN submission sub ON sub.assignment_id = a.assignment_id AND sub.student_id = ?
             WHERE a.course_id = ? AND a.grade = ?
             ORDER BY a.due_date ASC`,
            [studentId, courseId, student.grade]
        );

        res.json({
            course,
            studentGrade: student.grade,
            sessions,
            assignments,
        });
    } catch (err) {
        console.error('Error fetching classroom data:', err);
        res.status(500).json({ message: 'Server error' });
    }
});

module.exports = router;
