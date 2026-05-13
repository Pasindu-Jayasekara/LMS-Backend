const express = require('express');
const router = express.Router();
const db = require('../config/db');
const multer = require('multer');
const path = require('path');

// Configure multer for file uploads
const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, 'uploads/'),
    filename: (req, file, cb) => cb(null, Date.now() + path.extname(file.originalname))
});
const upload = multer({ storage });

// Helper to generate IDs
const generateId = (prefix) => {
    return `${prefix}${Math.floor(10000 + Math.random() * 90000)}`;
};

// POST /api/materials/upload
router.post('/upload', upload.single('file'), async (req, res) => {
    try {
        const { title, course_id, teacher_id } = req.body;
        
        if (!title || !course_id || !teacher_id || !req.file) {
            return res.status(400).json({ message: "All fields and a file are required." });
        }

        const material_id = generateId('MAT');
        const file_link = `/uploads/${req.file.filename}`;

        const sql = `
            INSERT INTO material (material_id, title, file_link, upload_date, course_id, teacher_id) 
            VALUES (?, ?, ?, CURDATE(), ?, ?)
        `;
        
        await db.query(sql, [material_id, title, file_link, course_id, teacher_id]);

        res.status(201).json({ message: "Material uploaded successfully!" });

    } catch (err) {
        console.error("Error uploading material:", err);
        res.status(500).json({ message: "Server error uploading material." });
    }
});

// GET /api/materials/teacher/:teacherId
router.get('/teacher/:teacherId', async (req, res) => {
    try {
        const { teacherId } = req.params;
        // Join with Course table to get the course title for the frontend
        const sql = `
            SELECT m.material_id, m.title, m.file_link, DATE_FORMAT(m.upload_date, '%Y-%m-%d') as upload_date, m.course_id, c.title as course_title
            FROM material m
            LEFT JOIN Course c ON m.course_id = c.course_id
            WHERE m.teacher_id = ?
            ORDER BY m.upload_date DESC
        `;
        const [rows] = await db.query(sql, [teacherId]);
        res.json(rows);
    } catch (err) {
        console.error("Error fetching materials:", err);
        res.status(500).json({ message: "Server error fetching materials." });
    }
});

// DELETE /api/materials/:materialId
router.delete('/:materialId', async (req, res) => {
    try {
        const { materialId } = req.params;
        const [result] = await db.query('DELETE FROM material WHERE material_id = ?', [materialId]);
        
        if (result.affectedRows === 0) {
            return res.status(404).json({ message: "Material not found." });
        }
        res.json({ message: "Material deleted successfully." });
    } catch (err) {
        console.error("Error deleting material:", err);
        res.status(500).json({ message: "Server error deleting material." });
    }
});

module.exports = router;
