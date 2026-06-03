const express = require('express');
const router = express.Router();
const tableController = require('../controllers/tableController');
const auth = require('../middleware/auth');

router.get('/', tableController.getTables);
router.get('/:id', tableController.getTableById);
router.post('/', auth, tableController.createTable);
router.put('/:id', auth, tableController.updateTable);
router.delete('/:id', auth, tableController.deleteTable);
router.put('/:id/reset', auth, tableController.resetTableStatus);
router.get('/:id/qrcode', auth, tableController.generateQRCode);

module.exports = router;
