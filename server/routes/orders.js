const express = require('express');
const router = express.Router();
const orderController = require('../controllers/orderController');
const auth = require('../middleware/auth');

router.get('/', auth, orderController.getOrders);
router.get('/statistics', auth, orderController.getStatistics);
router.get('/:id', orderController.getOrderById);
router.post('/', orderController.createOrder);
router.put('/:id/status', auth, orderController.updateOrderStatus);
router.put('/:id/payment', auth, orderController.updatePaymentStatus);
router.delete('/:id', auth, orderController.deleteOrder);

module.exports = router;
