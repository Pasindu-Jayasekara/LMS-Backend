const mysql = require('mysql2/promise');
require('dotenv').config();

async function setup() {
    const c = await mysql.createConnection({
        host: process.env.DB_HOST || 'localhost', 
        user: process.env.DB_USER || 'root', 
        password: process.env.DB_PASSWORD || 'Ppj@031119', 
        database: process.env.DB_NAME || 'gcbt_lms'
    });

    console.log('Connected to MySQL...');

    // 1. Add monthly_fee to Course table if not exists
    try {
        await c.query(`ALTER TABLE Course ADD COLUMN monthly_fee DECIMAL(10, 2) DEFAULT 3500.00`);
        console.log('Added monthly_fee column to Course table.');
    } catch (e) {
        // Will throw an error if the column already exists, which is fine
        if (e.code === 'ER_DUP_FIELDNAME') {
            console.log('monthly_fee column already exists in Course table.');
        } else {
            console.error('Error altering Course table:', e.message);
        }
    }

    // 2. Recreate Payment table
    try {
        await c.query(`DROP TABLE IF EXISTS Payment`);
        
        await c.query(`
            CREATE TABLE Payment (
                payment_id INT AUTO_INCREMENT PRIMARY KEY,
                student_id VARCHAR(20) NOT NULL,
                course_id VARCHAR(20) NOT NULL,
                payment_month VARCHAR(50) NOT NULL,
                amount_paid DECIMAL(10, 2) NOT NULL,
                receipt_url VARCHAR(255) NOT NULL,
                status ENUM('Pending', 'Approved', 'Rejected') DEFAULT 'Pending',
                submitted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (student_id) REFERENCES Student(student_id),
                FOREIGN KEY (course_id) REFERENCES Course(course_id)
            )
        `);
        console.log('Payment table recreated for manual uploads successfully');
    } catch (e) {
        console.error('Error recreating Payment table:', e.message);
    }

    await c.end();
    process.exit(0);
}

setup().catch(e => { console.error(e.message); process.exit(1); });
