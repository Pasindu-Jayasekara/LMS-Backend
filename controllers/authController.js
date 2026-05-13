const db = require('../config/db');
const bcrypt = require('bcryptjs');

// Helper function to generate Custom IDs (e.g., ST001, T005)

const generateCustomId = async (role) => {
    let tableName = '';
    let prefix = '';
    let idColumn = '';

    if (role === 'Student') {
        tableName = 'Student';
        prefix = 'ST';
        idColumn = 'student_id';
    } else if (role === 'Teacher') {
        tableName = 'Teacher';
        prefix = 'T';
        idColumn = 'teacher_id';
    } else if (role === 'Admin') {
        tableName = 'Admin';
        prefix = 'ADM';
        idColumn = 'admin_id';
    }

    // 1. Get the last ID from the database
    const [rows] = await db.query(`SELECT ${idColumn} FROM ${tableName} ORDER BY ${idColumn} DESC LIMIT 1`);

    if (rows.length === 0) {
        return `${prefix}001`; // First user ever
    }

    // 2. Extract number and increment (e.g., ST005 -> 5 -> 6 -> ST006)
    const lastId = rows[0][idColumn];
    const numberPart = parseInt(lastId.replace(prefix, '')); // Remove 'ST' and get number
    const nextNumber = numberPart + 1;
    
    // Pad with zeros (e.g., 6 -> "006")
    return `${prefix}${String(nextNumber).padStart(3, '0')}`;
};

exports.register = async (req, res) => {
    const { firstName, lastName, email, password, role, contact, grade, specialization } = req.body;

    try {
        const newId = await generateCustomId(role);
        
        // --- SECURITY STEP: HASH THE PASSWORD ---
        
        const hashedPassword = await bcrypt.hash(password, 10); 

        let query = '';
        let values = [];

        if (role === 'Student') {
            query = `INSERT INTO Student (student_id, first_name, last_name, email, password, contact, grade, registration_date) VALUES (?, ?, ?, ?, ?, ?, ?, NOW())`;
            values = [newId, firstName, lastName, email, hashedPassword, contact, grade];
            
        } else if (role === 'Teacher') {
            query = `INSERT INTO Teacher (teacher_id, first_name, last_name, email, password, contact, specialization) VALUES (?, ?, ?, ?, ?, ?, ?)`;
            values = [newId, firstName, lastName, email, hashedPassword, contact, specialization];

        } else {
            query = `INSERT INTO Admin (admin_id, first_name, last_name, email, password, contact) VALUES (?, ?, ?, ?, ?, ?)`;
            values = [newId, firstName, lastName, email, hashedPassword, contact];
        }

        
        await db.query(query, values);
        res.status(201).json({ message: 'User registered successfully', userId: newId });

    } catch (error) {
        console.error(error);
        if (error.code === 'ER_DUP_ENTRY') res.status(400).json({ message: 'Email already exists' });
        else res.status(500).json({ message: 'Server error' });
    }
};

exports.login = async (req, res) => {
    const { email, password, role } = req.body;

    //Backend Validation before running database query
    if (!email || !password || !role) {
        return res.status(400).json({ message: 'Please provide email, password, and role' });
    }

    try {
        let tableName = '';
        if (role === 'Student') tableName = 'Student';
        else if (role === 'Teacher') tableName = 'Teacher';
        else if (role === 'Admin') tableName = 'Admin';
        else return res.status(400).json({ message: 'Invalid role selected' });

        const [rows] = await db.query(`SELECT * FROM ${tableName} WHERE email = ?`, [email]);

        if (rows.length === 0) {
            return res.status(404).json({ message: 'User not found' });
        }

        const user = rows[0];
        let isMatch = false;

        // --- SMART PASSWORD CHECK ---
        
        if (user.password.startsWith('$2a$') || user.password.startsWith('$2b$')) {   // bcrypt hashes always start with $2a$, $2b$, or $2y$
            
            // Compare hashed password
            isMatch = await bcrypt.compare(password, user.password);

        } else {
            
            // Compare plain text password (for your older database entries)
            // .trim() is added just in case there are invisible spaces in MySQL

            isMatch = (password.trim() === user.password.trim()); 
        }

        if (!isMatch) {
            return res.status(401).json({ message: 'Invalid password' });
        }

        // Return the exact ID based on the role
        res.json({
            message: 'Login successful',
            role: role,
            userId: user.student_id || user.teacher_id || user.admin_id
        });

    } catch (error) {
        console.error("Login Error:", error);
        res.status(500).json({ message: 'Server error during login' });
    }
};