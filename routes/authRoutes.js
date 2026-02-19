const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');

// Define the POST route for login
router.post('/login', authController.login);

// Add this line below the login route
router.post('/register', authController.register);

module.exports = router;