const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const auth = require('../middleware/auth');

router.post('/login', authController.login);
router.post('/mini-login', authController.miniLogin);
router.get('/profile', auth(['admin']), authController.getProfile);

module.exports = router;
