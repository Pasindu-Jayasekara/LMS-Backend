const express = require('express');
const router = express.Router();
const db = require('../config/db');

// Helper function to generate unique ID
const generateId = async (prefix, table, idColumn) => {
    const [rows] = await db.query(`SELECT ${idColumn} FROM ${table} ORDER BY ${idColumn} DESC LIMIT 1`);
    if (rows.length === 0) return `${prefix}001`;
    const lastId = rows[0][idColumn];
    const num = parseInt(lastId.substring(prefix.length)) + 1;
    return `${prefix}${num.toString().padStart(3, '0')}`;
};

// 1. GET /my-courses/:teacherId: Fetch active courses for dropdown
router.get('/my-courses/:teacherId', async (req, res) => {
    try {
        const { teacherId } = req.params;
        const sql = `SELECT course_id, title FROM Course WHERE teacher_id = ?`;
        const [rows] = await db.query(sql, [teacherId]);
        res.json(rows);
    } catch (err) {
        console.error("Error fetching teacher courses:", err);
        res.status(500).json({ message: "Server error fetching courses." });
    }
});

// 2. GET /list/:teacherId: Fetch all announcements by exact teacher
router.get('/list/:teacherId', async (req, res) => {
    try {
        const { teacherId } = req.params;
        const sql = `
            SELECT a.*, c.title as course_title 
            FROM announcement a 
            LEFT JOIN Course c ON a.course_id = c.course_id 
            WHERE a.teacher_id = ? 
            ORDER BY a.created_at DESC
        `;
        const [rows] = await db.query(sql, [teacherId]);
        res.json(rows);
    } catch (err) {
        console.error("Error fetching announcements:", err);
        res.status(500).json({ message: "Server error fetching announcements." });
    }
});

// 3. POST /create: Create new announcement
router.post('/create', async (req, res) => {
    try {
        const { teacher_id, course_id, grade, title, message } = req.body;
        
        if (!title || !message) {
            return res.status(400).json({ message: "Title and message are required." });
        }

        const newId = await generateId('ANC', 'announcement', 'announcement_id');

        const sql = `
            INSERT INTO announcement (announcement_id, teacher_id, course_id, grade, title, message, created_at, posted_date)
            VALUES (?, ?, ?, ?, ?, ?, NOW(), CURDATE())
        `;
        await db.query(sql, [newId, teacher_id || null, course_id || null, grade || null, title, message]);

        res.status(201).json({ message: "Announcement posted successfully!", id: newId });
    } catch (err) {
        console.error("Error creating announcement:", err);
        res.status(500).json({ message: "Server error creating announcement." });
    }
});

// 4. DELETE /delete/:announcementId: Delete announcement securely
router.delete('/delete/:announcementId', async (req, res) => {
    try {
        const { announcementId } = req.params;
        const sql = `DELETE FROM announcement WHERE announcement_id = ?`;
        await db.query(sql, [announcementId]);
        res.json({ message: "Announcement deleted securely." });
    } catch (err) {
        console.error("Error deleting announcement:", err);
        res.status(500).json({ message: "Server error deleting announcement." });
    }
});

module.exports = router;
