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
        
        // Rename content to message_text
        try {
            await c.query(`ALTER TABLE Message CHANGE content message_text TEXT NOT NULL`);
            console.log('Renamed content to message_text.');
        } catch (e) {
            if (!e.message.includes("Unknown column 'content'")) {
               console.error(e.message);
            }
        }

        // Rename sent_time to sent_at
        try {
            await c.query(`ALTER TABLE Message CHANGE sent_time sent_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP`);
            console.log('Renamed sent_time to sent_at.');
        } catch (e) {
            if (!e.message.includes("Unknown column 'sent_time'")) {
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
