const express = require('express');
const router = express.Router();
const storeController = require('../controllers/storeController');
const auth = require('../middleware/auth');

router.get('/', storeController.getStore);
router.put('/', auth, storeController.updateStore);

module.exports = router;
