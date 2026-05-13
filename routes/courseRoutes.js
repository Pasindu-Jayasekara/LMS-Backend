const express = require('express');
const router = express.Router();
const db = require('../config/db');

// --- 1. GET: Fetch all courses to show in the list ---
router.get('/', async (req, res) => {
    try {
        const sql = `
            SELECT 
                c.course_id as id, 
                c.title,
                c.description,
                c.enrollment_key,
                c.teacher_id,
                CONCAT(t.first_name, ' ', t.last_name) as teacher, 
                DATE_FORMAT(c.start_date, '%Y-%m-%d') as start, 
                DATE_FORMAT(c.end_date, '%Y-%m-%d') as end
            FROM Course c
            LEFT JOIN Teacher t ON c.teacher_id = t.teacher_id
            ORDER BY c.start_date DESC
        `;
        const [rows] = await db.query(sql);
        res.json(rows);
    } catch (err) {
        console.error("Error fetching courses:", err);
        res.status(500).json({ message: "Server Error" });
    }
});

// --- 3. GET: Fetch courses for a specific teacher ---
router.get('/teacher/:teacherId', async (req, res) => {
    try {
        const teacherId = req.params.teacherId;
        
        // This query ONLY gets courses where teacher_id matches 'T005'
        const sql = `
            SELECT course_id, title 
            FROM Course 
            WHERE teacher_id = ?
        `;
        
        const [rows] = await db.query(sql, [teacherId]);
        res.json(rows);
    } catch (err) {
        console.error("Error fetching teacher courses:", err);
        res.status(500).json({ message: "Server Error" });
    }
});

// --- 2. POST: Add a new course ---
router.post('/add', async (req, res) => {
    try {
        const { course_id, title, description, start_date, end_date, enrollment_key, teacher_id, monthly_fee } = req.body;
        
        //if(!course_id || !title || !start_date || !end_date){
        //return res.status(400).json({ message: 'Please provide email, password, and role' });
       //}
       
        // SQL query that matches your Course table structure
        const sql = `
            INSERT INTO Course (course_id, title, description, start_date, end_date, enrollment_key, teacher_id, monthly_fee) 
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `;
        
        await db.query(sql, [course_id, title, description, start_date, end_date, enrollment_key, teacher_id || null, monthly_fee || 3500.00]);
        
        res.status(201).json({ message: "Course created successfully!" });

    } catch (err) {
        console.error("Error adding course:", err);
        // This is often due to duplicate Course ID or missing Teacher ID
        res.status(500).json({ message: "Failed to create course", error: err.message });
    }
});

// --- 4. DELETE: Remove a course ---
router.delete('/delete/:course_id', async (req, res) => {
    try {
        const { course_id } = req.params;

        // To maintain data integrity, we must delete records from child tables first.
        // The order is important due to foreign key constraints.
        // For a production application, wrapping these in a database transaction is best practice.

        // 1. Delete submissions related to assignments of this course (nested dependency)
        await db.query('DELETE FROM submission WHERE assignment_id IN (SELECT assignment_id FROM assignment WHERE course_id = ?)', [course_id]);

        // 2. Delete assignments for this course
        await db.query('DELETE FROM assignment WHERE course_id = ?', [course_id]);

        // 3. Delete class sessions for this course
        await db.query('DELETE FROM classsession WHERE course_id = ?', [course_id]);

        // 4. Delete student enrollments for this course
        await db.query('DELETE FROM studentenrollment WHERE course_id = ?', [course_id]);

        // 5. Delete announcements for this course
        await db.query('DELETE FROM announcement WHERE course_id = ?', [course_id]);

        // 6. Delete payments for this course
        await db.query('DELETE FROM payment WHERE course_id = ?', [course_id]);

        // 7. Finally, delete the course itself
        const [result] = await db.query('DELETE FROM Course WHERE course_id = ?', [course_id]);

        if (result.affectedRows === 0) return res.status(404).json({ message: "Course not found." });

        res.json({ message: "Course and all related records deleted successfully!" });
    } catch (err) {
        console.error("Error deleting course:", err);
        res.status(500).json({ message: "Server Error during course deletion.", error: err.message });
    }
});

// --- 5. PUT: Edit an existing course ---
router.put('/edit/:course_id', async (req, res) => {
    try {
        const { course_id } = req.params;
        const { title, description, start_date, end_date, enrollment_key, teacher_id, monthly_fee } = req.body;
        
        const sql = `
            UPDATE Course 
            SET title = ?, description = ?, start_date = ?, end_date = ?, enrollment_key = ?, teacher_id = ?, monthly_fee = ?
            WHERE course_id = ?
        `;
        await db.query(sql, [title, description, start_date, end_date, enrollment_key, teacher_id || null, monthly_fee || 3500.00, course_id]);
        res.json({ message: "Course updated successfully!" });
    } catch (err) {
        console.error("Error updating course:", err);
        res.status(500).json({ message: "Server Error" });
    }
});

module.exports = router;