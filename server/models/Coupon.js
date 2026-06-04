const mongoose = require('mongoose');

const couponSchema = new mongoose.Schema({
  memberId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Member',
    required: true
  },
  templateId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'CouponTemplate',
    required: true
  },
  name: {
    type: String,
    required: true
  },
  type: {
    type: String,
    enum: ['discount', 'amount', 'points_discount', 'free_dish'],
    required: true
  },
  value: {
    type: Number,
    required: true,
    min: 0
  },
  minAmount: {
    type: Number,
    default: 0,
    min: 0
  },
  code: {
    type: String,
    unique: true,
    required: true
  },
  status: {
    type: String,
    enum: ['unused', 'used', 'expired', 'disabled'],
    default: 'unused'
  },
  source: {
    type: String,
    enum: ['activity', 'register', 'recharge', 'points_exchange', 'admin_gift', 'birthday'],
    required: true
  },
  sourceId: {
    type: String,
    default: ''
  },
  usedOrderId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Order',
    default: null
  },
  usedAt: {
    type: Date,
    default: null
  },
  startTime: {
    type: Date,
    required: true
  },
  endTime: {
    type: Date,
    required: true
  },
  description: {
    type: String,
    default: ''
  }
}, {
  timestamps: true
});

couponSchema.index({ memberId: 1 });
couponSchema.index({ templateId: 1 });
couponSchema.index({ code: 1 });
couponSchema.index({ status: 1 });
couponSchema.index({ endTime: 1 });

module.exports = mongoose.model('Coupon', couponSchema);
