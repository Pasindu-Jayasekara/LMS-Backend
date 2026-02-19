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

module.exports = router;