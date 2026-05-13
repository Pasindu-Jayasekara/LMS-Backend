const express = require('express');
const router = express.Router();
const db = require('../config/db');

// 1. GET /teacher/:teacherId: Fetch all assignments for all courses taught by the teacher
router.get('/teacher/:teacherId', async (req, res) => {
    try {
        const { teacherId } = req.params;
        const sql = `
            SELECT 
                a.assignment_id as id, a.title, c.title as course, a.due_date as due,
                (SELECT COUNT(*) FROM student WHERE grade = a.grade) as total,
                (SELECT COUNT(*) FROM submission WHERE assignment_id = a.assignment_id) as submitted
            FROM assignment a
            JOIN course c ON a.course_id = c.course_id
            WHERE c.teacher_id = ?
            ORDER BY a.due_date DESC
        `;
        const [rows] = await db.query(sql, [teacherId]);
        res.json(rows);
    } catch (err) {
        console.error("Error fetching assignments:", err);
        res.status(500).json({ message: "Server error while fetching assignments" });
    }
});

// 2. GET /details/:assignmentId: Fetch detailed counts and submissions joined with students
router.get('/details/:assignmentId', async (req, res) => {
    try {
        const { assignmentId } = req.params;

        // Step 1: Get the assignment grade
        const [assignmentRows] = await db.query('SELECT grade FROM assignment WHERE assignment_id = ?', [assignmentId]);
        if (assignmentRows.length === 0) return res.status(404).json({ message: "Assignment not found" });
        const targetGrade = assignmentRows[0].grade;

        // Step 2: Fetch students joined with submissions
        const submissionSql = `
            SELECT 
                s.student_id, CONCAT(s.first_name, ' ', s.last_name) as name,
                sub.submission_id as id, sub.file_path as file, sub.grade as grade, sub.feedback 
            FROM student s
            LEFT JOIN submission sub ON s.student_id = sub.student_id AND sub.assignment_id = ?
            WHERE s.grade = ?
        `;
        const [submissions] = await db.query(submissionSql, [assignmentId, targetGrade]);

        // Standardize output for the frontend
        const normalizedSubmissions = submissions.map(sub => ({
            id: sub.id || sub.student_id, // Fallback to student_id to uniquely identify rows
            submission_id: sub.id, // Actual submission ID (null if not submitted)
            name: sub.name,
            file: sub.file || '',
            grade: sub.grade || 'Pending',
            feedback: sub.feedback || '-'
        }));

        res.json({ submissions: normalizedSubmissions });
    } catch (err) {
        console.error("Error fetching assignment details:", err);
        res.status(500).json({ message: "Server error while fetching details" });
    }
});

// 3. PUT /grade/:submissionId: Update grade and feedback
router.put('/grade/:submissionId', async (req, res) => {
    try {
        const { submissionId } = req.params;
        const { grade, feedback } = req.body;

        if (!grade) {
            return res.status(400).json({ message: "Grade is required" });
        }

        const sql = `UPDATE submission SET grade = ?, feedback = ? WHERE submission_id = ?`;
        await db.query(sql, [grade, feedback, submissionId]);

        res.json({ message: "Grade updated successfully" });
    } catch (err) {
        console.error("Error updating grade:", err);
        res.status(500).json({ message: "Server error while updating grade" });
    }
});

module.exports = router;
