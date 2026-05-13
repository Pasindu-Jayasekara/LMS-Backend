const mysql = require('mysql2/promise');
require('dotenv').config();

async function setup() {
    const c = await mysql.createConnection({
        host: process.env.DB_HOST || 'localhost', 
        user: process.env.DB_USER || 'root', 
        password: process.env.DB_PASSWORD || 'Ppj@031119', // Fallbacks, but ideally process.env is populated
        database: process.env.DB_NAME || 'gcbt_lms'
    });

    console.log('Connected to MySQL...');

    // Create Payment table
    try {
        await c.query(`
            CREATE TABLE IF NOT EXISTS Payment (
                payment_id INT AUTO_INCREMENT PRIMARY KEY,
                student_id VARCHAR(20) NOT NULL,
                course_id VARCHAR(20) NOT NULL,
                amount_paid DECIMAL(10, 2) NOT NULL,
                status ENUM('Pending', 'Approved', 'Failed') DEFAULT 'Pending',
                stripe_session_id VARCHAR(255),
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (student_id) REFERENCES Student(student_id),
                FOREIGN KEY (course_id) REFERENCES Course(course_id)
            )
        `);
        console.log('Payment table created successfully');
    } catch (e) {
        console.error('Table creation error:', e.message);
    }

    await c.end();
    process.exit(0);
}

setup().catch(e => { console.error(e.message); process.exit(1); });
