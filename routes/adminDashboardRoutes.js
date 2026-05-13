const express = require('express');
const router = express.Router();
const db = require('../config/db');

// GET /api/admin/dashboard-stats
router.get('/dashboard-stats', async (req, res) => {
    try {
        const [
            [studentCount],
            [teacherCount],
            [courseCount]
        ] = await Promise.all([
            db.query('SELECT COUNT(*) AS total FROM Student'),
            db.query('SELECT COUNT(*) AS total FROM Teacher'),
            db.query('SELECT COUNT(*) AS total FROM Course')
        ]);

        res.json({
            students: studentCount[0].total,
            teachers: teacherCount[0].total,
            courses: courseCount[0].total,
            revenue: 825000 // static dummy value
        });
    } catch (err) {
        console.error("Error fetching dashboard stats:", err);
        res.status(500).json({ message: "Server error while fetching dashboard stats." });
    }
});

module.exports = router;
