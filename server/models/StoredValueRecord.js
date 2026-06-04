const mongoose = require('mongoose');

const storedValueRecordSchema = new mongoose.Schema({
  memberId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Member',
    required: true
  },
  activityId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'StoredValueActivity',
    default: null
  },
  orderNo: {
    type: String,
    unique: true,
    required: true
  },
  rechargeAmount: {
    type: Number,
    required: true,
    min: 0
  },
  giftAmount: {
    type: Number,
    default: 0,
    min: 0
  },
  giftPoints: {
    type: Number,
    default: 0,
    min: 0
  },
  balanceBefore: {
    type: Number,
    required: true,
    min: 0
  },
  balanceAfter: {
    type: Number,
    required: true,
    min: 0
  },
  paymentMethod: {
    type: String,
    enum: ['wechat', 'alipay', 'balance', 'cash', 'card'],
    default: 'wechat'
  },
  paymentStatus: {
    type: String,
    enum: ['pending', 'paid', 'failed', 'refunded'],
    default: 'pending'
  },
  paidAt: {
    type: Date,
    default: null
  },
  operatorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Admin',
    default: null
  },
  remark: {
    type: String,
    default: ''
  },
  refundedAt: {
    type: Date,
    default: null
  },
  refundReason: {
    type: String,
    default: ''
  }
}, {
  timestamps: true
});

storedValueRecordSchema.index({ memberId: 1 });
storedValueRecordSchema.index({ orderNo: 1 });
storedValueRecordSchema.index({ paymentStatus: 1 });
storedValueRecordSchema.index({ createdAt: -1 });

module.exports = mongoose.model('StoredValueRecord', storedValueRecordSchema);
