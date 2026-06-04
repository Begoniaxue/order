const express = require('express');
const router = express.Router();
const memberLevelController = require('../controllers/memberLevelController');
const auth = require('../middleware/auth');

router.get('/', memberLevelController.getLevels);
router.post('/', auth(['admin']), memberLevelController.createLevel);
router.put('/:id', auth(['admin']), memberLevelController.updateLevel);
router.delete('/:id', auth(['admin']), memberLevelController.deleteLevel);
router.post('/:id/set-default', auth(['admin']), memberLevelController.setDefaultLevel);

module.exports = router;
