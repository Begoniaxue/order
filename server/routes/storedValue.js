const express = require('express');
const router = express.Router();
const storedValueController = require('../controllers/storedValueController');
const auth = require('../middleware/auth');

router.get('/activities', storedValueController.getActivities);
router.post('/activities', auth(['admin']), storedValueController.createActivity);
router.put('/activities/:id', auth(['admin']), storedValueController.updateActivity);
router.delete('/activities/:id', auth(['admin']), storedValueController.deleteActivity);

router.post('/recharge', auth(['member']), storedValueController.recharge);
router.get('/records', auth(['member']), storedValueController.getRecords);
router.get('/all-records', auth(['admin']), storedValueController.getAllRecords);

module.exports = router;
