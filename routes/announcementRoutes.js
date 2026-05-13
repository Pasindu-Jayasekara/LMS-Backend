const express = require('express');
const router = express.Router();
const db = require('../config/db'); // Your DB connection

// GET http://localhost:5000/api/announcements
router.get('/', async (req, res) => {
    try {
        // We order by posted_date DESC so the newest shows first
        const sql = `
            SELECT announcement_id, title, message, DATE_FORMAT(posted_date, '%Y-%m-%d') as date 
            FROM Announcement 
            ORDER BY posted_date DESC
        `;
        
        const [rows] = await db.query(sql);
        res.json(rows);
    } catch (err) {
        console.error("Error fetching announcements:", err);
        res.status(500).json({ message: "Server Error" });
    }

});

// --- NEW: POST Announcement (Used by Admin Dashboard) ---
router.post('/add', async (req, res) => {
    try {
        const { title, message } = req.body;
        
        // In a real app, admin_id comes from login. For now, we hardcode ADM001.
        const admin_id = 'ADM001'; 
        
        // Generate a simple unique ID (e.g., AN12345)
        const announcement_id = 'AN' + Math.floor(Math.random() * 100000); 

        const sql = `
            INSERT INTO Announcement (announcement_id, title, message, posted_date, admin_id) 
            VALUES (?, ?, ?, CURDATE(), ?)
        `;
        
        // We pass the actual values to replace the '?' marks
        await db.query(sql, [announcement_id, title, message, admin_id]);

        res.status(201).json({ message: "Announcement posted successfully!" });

    } catch (err) {
        console.error("Error adding announcement:", err);
        res.status(500).json({ message: "Server Error while adding announcement" });
    }
});

// DELETE /api/announcements/:id — Remove an announcement by its primary key
router.delete('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const [result] = await db.query('DELETE FROM Announcement WHERE announcement_id = ?', [id]);

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: "Announcement not found." });
        }

        res.json({ message: "Announcement deleted successfully." });
    } catch (err) {
        console.error("Error deleting announcement:", err);
        res.status(500).json({ message: "Server Error while deleting announcement" });
    }
});

module.exports = router;