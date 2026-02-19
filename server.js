// server.js
const express = require('express');
const cors = require('cors');
const db = require('./config/db'); // Import the database connection
require('dotenv').config();

// IMPORT THE ROUTES
const authRoutes = require('./routes/authRoutes');
const announcementRoutes = require('./routes/announcementRoutes');


const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors()); // Allow frontend to access
app.use(express.json()); // Parse JSON bodies (for login data etc.)

// USE THE ROUTES
app.use('/api/auth', authRoutes);
app.use('/api/announcements', announcementRoutes);

/*app.use((req, res, next) => {
    console.log(`${req.method} request made to: ${req.url}`);
    next();
});*/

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