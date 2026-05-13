const db = require('./config/db');

async function test() {
    try {
        // Check student contacts for ST003
        const studentId = 'ST003';
        const [contacts] = await db.query(`
            SELECT DISTINCT 
                t.teacher_id as contact_id, 
                CONCAT(t.first_name, ' ', t.last_name) as name, 
                c.title as course_title,
                'Teacher' as role
            FROM Teacher t 
            JOIN Course c ON t.teacher_id = c.teacher_id 
            JOIN StudentEnrollment se ON c.course_id = se.course_id 
            WHERE se.student_id = ? AND se.status = 'Active'
        `, [studentId]);
        console.log("Student contacts:", contacts);

        // Check message schema
        const [desc] = await db.query('DESCRIBE Message');
        console.log("\nMessage columns:", desc.map(r => r.Field));

        // Check a sample conversation
        const [msgs] = await db.query(`SELECT * FROM Message LIMIT 5`);
        console.log("\nSample messages:", msgs);

    } catch (e) {
        console.error("Error:", e.message);
    } finally {
        process.exit();
    }
}
test();
