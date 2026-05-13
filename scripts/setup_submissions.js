const mysql = require('mysql2/promise');
require('dotenv').config();

async function setup() {
    const c = await mysql.createConnection({
        host: process.env.DB_HOST || 'localhost', 
        user: process.env.DB_USER || 'root', 
        password: process.env.DB_PASSWORD || 'Ppj@031119', 
        database: process.env.DB_NAME || 'gcbt_lms'
    });

    try {
        console.log('Connected to MySQL...');
        
        // Add student_name if it doesn't exist
        try {
            await c.query(`ALTER TABLE Submission ADD COLUMN student_name VARCHAR(100)`);
            console.log('Added student_name column.');
        } catch (e) {
            if (e.code !== 'ER_DUP_FIELDNAME') console.error(e.message);
        }

        // Rename file_link to file_path if it hasn't been renamed yet
        try {
            await c.query(`ALTER TABLE Submission CHANGE file_link file_path VARCHAR(255)`);
            console.log('Renamed file_link to file_path.');
        } catch (e) {
            if (!e.message.includes("Unknown column 'file_link'")) {
               console.error(e.message);
            }
        }
        
    } catch (e) {
        console.error('Error:', e.message);
    } finally {
        await c.end();
        process.exit();
    }
}
setup();
