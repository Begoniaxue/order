const express = require('express');
const router = express.Router();
const couponController = require('../controllers/couponController');
const auth = require('../middleware/auth');

router.get('/templates', couponController.getTemplates);
router.post('/templates', auth(['admin']), couponController.createTemplate);
router.put('/templates/:id', auth(['admin']), couponController.updateTemplate);
router.delete('/templates/:id', auth(['admin']), couponController.deleteTemplate);

router.get('/exchange-mall', couponController.getExchangeMall);
router.post('/exchange-coupon', auth(['member']), couponController.exchangeCoupon);
router.post('/exchange-dish', auth(['member']), couponController.exchangeDish);
router.post('/use', auth(['member']), couponController.useCoupon);

router.get('/my-coupons', auth(['member']), couponController.getCoupons);
router.get('/', auth(['admin']), couponController.getAllCoupons);
router.post('/grant', auth(['admin']), couponController.grantCoupon);

module.exports = router;
