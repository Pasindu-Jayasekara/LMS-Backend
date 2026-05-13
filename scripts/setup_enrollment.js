const mysql = require('mysql2/promise');

async function setup() {
    const c = await mysql.createConnection({
        host: 'localhost', user: 'root', password: 'Ppj@031119', database: 'gcbt_lms'
    });

    // Add target_grade to course if it doesn't exist
    try {
        await c.query('ALTER TABLE course ADD COLUMN target_grade VARCHAR(10) NULL');
        console.log('Added target_grade to course table');
    } catch (e) {
        console.log('target_grade column:', e.message);
    }

    // Create StudentEnrollment junction table
    try {
        await c.query(`
            CREATE TABLE IF NOT EXISTS studentenrollment (
                enrollment_id INT AUTO_INCREMENT PRIMARY KEY,
                student_id VARCHAR(20) NOT NULL,
                course_id VARCHAR(20) NOT NULL,
                status ENUM('Pending','Active','Rejected') DEFAULT 'Pending',
                requested_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (student_id) REFERENCES student(student_id),
                FOREIGN KEY (course_id) REFERENCES course(course_id),
                UNIQUE KEY unique_enrollment (student_id, course_id)
            )
        `);
        console.log('StudentEnrollment table created successfully');
    } catch (e) {
        console.error('Table creation error:', e.message);
    }

    await c.end();
    process.exit(0);
}

setup().catch(e => { console.error(e.message); process.exit(1); });
