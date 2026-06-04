const express = require('express');
const router = express.Router();
const orderController = require('../controllers/orderController');
const auth = require('../middleware/auth');

router.get('/', auth(['admin']), orderController.getOrders);
router.get('/statistics', auth(['admin']), orderController.getStatistics);
router.get('/search', auth(['admin']), orderController.searchOrders);
router.get('/table/:tableId', orderController.getTableOrders);
router.get('/:id', orderController.getOrderById);
router.post('/', orderController.createOrder);
router.post('/:id/pay', orderController.payOrder);
router.post('/:id/addon', auth(['member']), orderController.addAddonOrder);
router.post('/:id/cancel', orderController.cancelOrder);
router.put('/:id/status', auth(['admin']), orderController.updateOrderStatus);
router.put('/:id/payment', auth(['admin']), orderController.updatePaymentStatus);
router.delete('/:id', auth(['admin']), orderController.deleteOrder);

module.exports = router;
