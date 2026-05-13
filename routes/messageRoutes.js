const express = require('express');
const router = express.Router();
const db = require('../config/db');

// Helper: generate a unique message_id using timestamp + random suffix
const generateMsgId = () => `MSG${Date.now()}${Math.floor(Math.random() * 100)}`;

// 1. GET /student-contacts/:studentId
router.get('/student-contacts/:studentId', async (req, res) => {
    try {
        const { studentId } = req.params;
        const sql = `
            SELECT DISTINCT 
                t.teacher_id as contact_id, 
                CONCAT(t.first_name, ' ', t.last_name) as name, 
                c.title as course_title,
                'Teacher' as role
            FROM Teacher t 
            JOIN Course c ON t.teacher_id = c.teacher_id 
            JOIN StudentEnrollment se ON c.course_id = se.course_id 
            WHERE se.student_id = ? AND se.status = 'Active'
        `;
        const [rows] = await db.query(sql, [studentId]);
        res.json(rows);
    } catch (err) {
        console.error("Error fetching student contacts:", err);
        res.status(500).json({ message: "Server error fetching contacts." });
    }
});

// 2. GET /teacher-contacts/:teacherId
router.get('/teacher-contacts/:teacherId', async (req, res) => {
    try {
        const { teacherId } = req.params;
        const sql = `
            SELECT DISTINCT 
                s.student_id as contact_id, 
                CONCAT(s.first_name, ' ', s.last_name) as name, 
                c.title as course_title,
                'Student' as role
            FROM Student s 
            JOIN StudentEnrollment se ON s.student_id = se.student_id 
            JOIN Course c ON se.course_id = c.course_id 
            WHERE c.teacher_id = ? AND se.status = 'Active' AND se.student_id = s.student_id
        `;
        const [rows] = await db.query(sql, [teacherId]);
        res.json(rows);
    } catch (err) {
        console.error("Error fetching teacher contacts:", err);
        res.status(500).json({ message: "Server error fetching contacts." });
    }
});


// 3. GET /conversation/:userId/:contactId
router.get('/conversation/:userId/:contactId', async (req, res) => {
    try {
        const { userId, contactId } = req.params;
        const sql = `
            SELECT message_id, sender_id, receiver_id, message_text, sent_at
            FROM Message 
            WHERE (sender_id = ? AND receiver_id = ?) 
               OR (sender_id = ? AND receiver_id = ?) 
            ORDER BY sent_at ASC
        `;
        const [rows] = await db.query(sql, [userId, contactId, contactId, userId]);
        res.json(rows);
    } catch (err) {
        console.error("Error fetching conversation:", err);
        res.status(500).json({ message: "Server error fetching conversation." });
    }
});


// 4. POST /send
router.post('/send', async (req, res) => {
    try {
        const { sender_id, receiver_id, message_text } = req.body;
        
        //Backend Validation before running database query

        if (!sender_id || !receiver_id || !message_text) {
            return res.status(400).json({ message: "sender_id, receiver_id, and message_text are required." });
        }
        if (message_text.trim().length === 0) {
            return res.status(400).json({
                message: 'Message cannot be empty'
            });
        }
        if (message_text.length > 1000) {
            return res.status(400).json({
                message: 'Message too long'
            });
        }

        const newId = generateMsgId();
        const sql = `
            INSERT INTO Message (message_id, sender_id, receiver_id, message_text, sent_at, status)
            VALUES (?, ?, ?, ?, NOW(), 'sent')`;
            
        await db.query(sql, [newId, sender_id, receiver_id, message_text]);
        res.status(201).json({ message: "Message sent.", message_id: newId });

    } catch (err) {
        console.error("Error sending message:", err);
        res.status(500).json({ message: "Server error sending message." });
    }
});

module.exports = router;
