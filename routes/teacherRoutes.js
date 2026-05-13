const express = require('express');
const router = express.Router();
const db = require('../config/db');

// --- 1. POST: Register a new Teacher ---
router.post('/register', async (req, res) => {
    try {
        const { first_name, last_name, email, password, contact, specialization } = req.body;
        
        // Auto-generate teacher ID (e.g., T1234)
        const teacher_id = 'T' + Math.floor(Math.random() * 10000).toString().padStart(4, '0');
        
        const sql = `
            INSERT INTO Teacher (teacher_id, first_name, last_name, email, password, contact, specialization) 
            VALUES (?, ?, ?, ?, ?, ?, ?)
        `;
        
        await db.query(sql, [teacher_id, first_name, last_name, email, password, contact, specialization]);
        
        res.status(201).json({ message: "Teacher registered successfully!" });
    } catch (err) {
        console.error("Error registering teacher:", err);
        res.status(500).json({ message: "Failed to register. Ensure Teacher ID and Email are unique." });
    }
});

// --- 2. GET: Fetch all Teachers (For the Admin User Management page later) ---
router.get('/', async (req, res) => {
    try {
        // We format the data to match what the Admin table expects
        const sql = `
            SELECT 
                teacher_id as id, 
                CONCAT(first_name, ' ', last_name) as name, 
                email, 
                'Teacher' as role, 
                'Active' as status 
            FROM Teacher
        `;
        const [rows] = await db.query(sql);
        res.json(rows);
    } catch (err) {
        console.error("Error fetching teachers:", err);
        res.status(500).json({ message: "Server Error" });
    }
});

module.exports = router;