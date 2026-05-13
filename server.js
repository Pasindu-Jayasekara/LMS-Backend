// server.js
const express = require('express');
const cors = require('cors');
const path = require('path');
const db = require('./config/db'); // Import the database connection
require('dotenv').config();

// IMPORT THE ROUTES
const authRoutes = require('./routes/authRoutes');
const announcementRoutes = require('./routes/announcementRoutes');
const dashboardRoutes = require('./routes/dashboard');
const courseRoutes = require('./routes/courseRoutes');
const classroomRoutes = require('./routes/classroomRoutes');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors()); // Allow frontend to access

app.use(express.json()); // Parse JSON bodies (for login data etc.)
// Expose uploads directory statically so files can be accessed/downloaded
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// USE THE ROUTES
app.use('/api/auth', authRoutes);
app.use('/api/announcements', announcementRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/courses', courseRoutes);
app.use('/api/teachers', require('./routes/teacherRoutes'));
app.use('/api/teacher-courses', require('./routes/teacherCourseRoutes'));
app.use('/api/admin', require('./routes/adminUserRoutes'));
app.use('/api/admin', require('./routes/adminDashboardRoutes'));
app.use('/api/admin', require('./routes/adminProfileRoutes'));
app.use('/api/classroom', classroomRoutes);
app.use('/api/teacher/announcements', require('./routes/teacherAnnouncementRoutes'));
app.use('/api/teacher/profile', require('./routes/teacherProfileRoutes'));
app.use('/api/messages', require('./routes/messageRoutes'));
app.use('/api/student', require('./routes/studentDataRoutes'));
app.use('/api/student/courses', require('./routes/studentCourseRoutes'));
app.use('/api/student/assignments', require('./routes/studentAssignmentRoutes'));
app.use('/api/student/profile', require('./routes/studentProfileRoutes'));
app.use('/api/ai', require('./routes/aiRoutes'));
app.use('/api/materials', require('./routes/materialRoutes'));
app.use('/api/payments', require('./routes/paymentRoutes'));
app.use('/api/admin/payments', require('./routes/adminPaymentRoutes'));

// Test Route to check Database Connection
app.get('/test-db', async (req, res) => {
    try {
        // Run a simple query to check connection
        const [rows] = await db.query('SELECT 1 + 1 AS result');
        res.json({
            message: 'Database connection successful!',
            result: rows[0].result
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Database connection failed', error: error.message });
    }
});

// Start Server
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});