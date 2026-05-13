const db = require('../config/db');

// 1. Fetch unified list of students and teachers
exports.getAllUsers = async (req, res) => {
    try {
        const sql = `
            SELECT student_id AS id, CONCAT(first_name, ' ', last_name) AS name, email, 'Student' AS role FROM Student
            UNION
            SELECT teacher_id AS id, CONCAT(first_name, ' ', last_name) AS name, email, 'Teacher' AS role FROM Teacher
            ORDER BY name ASC
        `;
        const [rows] = await db.query(sql);
        res.json(rows);
    } catch (err) {
        console.error("Error fetching unified users:", err);
        res.status(500).json({ message: "Server error while fetching users." });
    }
};

// 1.5 Helper route to get all teachers for dropdowns
exports.getTeachersList = async (req, res) => {
    try {
        const sql = `SELECT teacher_id, first_name, last_name FROM Teacher ORDER BY first_name ASC`;
        const [rows] = await db.query(sql);
        res.json(rows);
    } catch (err) {
        console.error("Error fetching teachers list:", err);
        res.status(500).json({ message: "Server error while fetching teachers." });
    }
};

// 2. Delete User
exports.deleteUser = async (req, res) => {
    try {
        const { role, id } = req.params;

        let sql = '';
        if (role === 'Student') {
            sql = `DELETE FROM Student WHERE student_id = ?`;
        } else if (role === 'Teacher') {
            sql = `DELETE FROM Teacher WHERE teacher_id = ?`;
        } else {
            return res.status(400).json({ message: "Invalid role specified for deletion." });
        }

        const [result] = await db.query(sql, [id]);

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: "User not found." });
        }

        res.json({ message: `${role} successfully deleted.` });
    } catch (err) {
        console.error("Error deleting user:", err);
        res.status(500).json({ message: "Server error during deletion." });
    }
};

// 3. Edit name and email
exports.updateUser = async (req, res) => {
    try {
        const { role, id } = req.params;
        const { firstName, lastName, email } = req.body;

        if (!firstName || !lastName || !email) {
            return res.status(400).json({ message: "Missing required fields (First Name, Last Name, Email)." });
        }

        let sql = '';
        if (role === 'Student') {
            sql = `UPDATE Student SET first_name = ?, last_name = ?, email = ? WHERE student_id = ?`;
        } else if (role === 'Teacher') {
            sql = `UPDATE Teacher SET first_name = ?, last_name = ?, email = ? WHERE teacher_id = ?`;
        } else {
            return res.status(400).json({ message: "Invalid role specified for update." });
        }

        const [result] = await db.query(sql, [firstName, lastName, email, id]);

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: "User not found." });
        }

        res.json({ message: `${role} updated successfully.` });
    } catch (err) {
        console.error("Error updating user:", err);
        res.status(500).json({ message: "Server error during user update." });
    }
};