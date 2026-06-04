const express = require('express');
const router = express.Router();
const refundController = require('../controllers/refundController');
const auth = require('../middleware/auth');

router.post('/', auth(['member', 'admin']), refundController.createRefundRequest);
router.get('/', auth(['admin']), refundController.getRefundRequests);
router.get('/:id', auth(['admin']), refundController.getRefundRequestById);
router.put('/:id/review', auth(['admin']), refundController.reviewRefundRequest);

module.exports = router;
