const express = require('express');
const router = express.Router();
const groupOrderController = require('../controllers/groupOrderController');

router.post('/', groupOrderController.createGroupOrder);
router.post('/join', groupOrderController.joinGroupOrder);
router.get('/:groupNo', groupOrderController.getGroupOrder);
router.get('/table/:tableId', groupOrderController.getGroupOrderByTable);

router.post('/:groupNo/items', groupOrderController.addItem);
router.put('/:groupNo/items/:itemId', groupOrderController.updateItem);
router.delete('/:groupNo/items/:itemId', groupOrderController.removeItem);

router.post('/:groupNo/leave', groupOrderController.leaveGroupOrder);
router.post('/:groupNo/settle', groupOrderController.settleGroupOrder);
router.post('/:groupNo/pay', groupOrderController.memberPay);
router.post('/:groupNo/cancel', groupOrderController.cancelGroupOrder);

module.exports = router;
