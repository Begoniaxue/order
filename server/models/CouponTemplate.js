const mongoose = require('mongoose');

const couponTemplateSchema = new mongoose.Schema({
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
  dishIds: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Dish'
  }],
  categoryIds: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Category'
  }],
  validType: {
    type: String,
    enum: ['fixed', 'relative'],
    default: 'fixed'
  },
  validDays: {
    type: Number,
    default: 0,
    min: 0
  },
  startTime: {
    type: Date,
    default: null
  },
  endTime: {
    type: Date,
    default: null
  },
  totalCount: {
    type: Number,
    default: 0,
    min: 0
  },
  usedCount: {
    type: Number,
    default: 0,
    min: 0
  },
  perMemberLimit: {
    type: Number,
    default: 1,
    min: 0
  },
  pointsRequired: {
    type: Number,
    default: 0,
    min: 0
  },
  isPointsExchange: {
    type: Boolean,
    default: false
  },
  description: {
    type: String,
    default: ''
  },
  useInstructions: {
    type: String,
    default: ''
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

couponTemplateSchema.index({ status: 1 });
couponTemplateSchema.index({ isPointsExchange: 1 });
couponTemplateSchema.index({ sort: 1 });

module.exports = mongoose.model('CouponTemplate', couponTemplateSchema);
