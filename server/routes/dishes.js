const express = require('express');
const router = express.Router();
const dishController = require('../controllers/dishController');
const auth = require('../middleware/auth');

router.get('/', dishController.getDishes);
router.get('/:id', dishController.getDishById);
router.post('/', auth, dishController.createDish);
router.put('/:id', auth, dishController.updateDish);
router.delete('/:id', auth, dishController.deleteDish);
router.put('/:id/stock', auth, dishController.updateStock);
router.post('/batch/status', auth, dishController.batchUpdateStatus);

module.exports = router;
