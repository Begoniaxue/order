const express = require('express');
const router = express.Router();
const memberController = require('../controllers/memberController');
const auth = require('../middleware/auth');

router.post('/register', memberController.register);
router.post('/login', memberController.login);
router.post('/quick-login', memberController.quickLogin);
router.get('/check/:phone', memberController.checkMemberByPhone);

router.get('/profile', auth(['member']), memberController.getProfile);
router.put('/profile', auth(['member']), memberController.updateProfile);
router.get('/points-records', auth(['member']), memberController.getMemberRecords);
router.get('/orders', auth(['member']), memberController.getMemberOrders);
router.get('/refund-requests', auth(['member']), require('../controllers/refundController').getMemberRefundRequests);

router.get('/', auth(['admin']), memberController.getMembers);
router.get('/:id', auth(['admin']), memberController.getProfile);
router.post('/:id/adjust-balance', auth(['admin']), memberController.adjustBalance);
router.post('/:id/adjust-points', auth(['admin']), memberController.adjustPoints);
router.put('/:id/status', auth(['admin']), memberController.updateMemberStatus);

module.exports = router;
