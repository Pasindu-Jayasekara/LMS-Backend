const express = require('express');
const router = express.Router();
const adminUserController = require('../controllers/adminUserController');

// 1. GET /api/admin/users
router.get('/users', adminUserController.getAllUsers);

// 1.5 GET /api/admin/teachers/list
router.get('/teachers/list', adminUserController.getTeachersList);

// 2. DELETE /api/admin/users/:role/:id
router.delete('/users/:role/:id', adminUserController.deleteUser);

// 3. PUT /api/admin/users/:role/:id
router.put('/users/:role/:id', adminUserController.updateUser);

module.exports = router;