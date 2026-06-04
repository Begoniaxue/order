const mongoose = require('mongoose');

const storedValueActivitySchema = new mongoose.Schema({
  name: {
    type: String,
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
  giftCouponIds: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'CouponTemplate'
  }],
  description: {
    type: String,
    default: ''
  },
  startTime: {
    type: Date,
    required: true
  },
  endTime: {
    type: Date,
    required: true
  },
  perMemberLimit: {
    type: Number,
    default: 0
  },
  totalLimit: {
    type: Number,
    default: 0
  },
  currentCount: {
    type: Number,
    default: 0
  },
  status: {
    type: String,
    enum: ['draft', 'active', 'ended', 'disabled'],
    default: 'draft'
  },
  sort: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true
});

storedValueActivitySchema.index({ status: 1 });
storedValueActivitySchema.index({ startTime: 1, endTime: 1 });
storedValueActivitySchema.index({ sort: 1 });

module.exports = mongoose.model('StoredValueActivity', storedValueActivitySchema);
