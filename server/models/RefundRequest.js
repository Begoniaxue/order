const mongoose = require('mongoose');

const refundRequestSchema = new mongoose.Schema({
  orderId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Order',
    required: true
  },
  memberId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Member',
    default: null
  },
  items: [{
    orderItemId: {
      type: String,
      required: true
    },
    dishId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Dish',
      required: true
    },
    dishName: {
      type: String,
      required: true
    },
    specName: {
      type: String,
      default: ''
    },
    price: {
      type: Number,
      required: true,
      min: 0
    },
    quantity: {
      type: Number,
      required: true,
      min: 1
    },
    subtotal: {
      type: Number,
      required: true,
      min: 0
    },
    itemStatus: {
      type: String,
      enum: ['pending', 'preparing', 'ready', 'served'],
      default: 'pending'
    }
  }],
  totalRefundAmount: {
    type: Number,
    required: true,
    min: 0
  },
  reason: {
    type: String,
    required: true
  },
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected', 'completed'],
    default: 'pending'
  },
  operatorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Admin',
    default: null
  },
  reviewRemark: {
    type: String,
    default: ''
  },
  reviewedAt: {
    type: Date,
    default: null
  },
  refundMethod: {
    type: String,
    enum: ['original', 'balance', 'cash'],
    default: 'original'
  },
  refundedAt: {
    type: Date,
    default: null
  },
  refundTransactionId: {
    type: String,
    default: ''
  }
}, {
  timestamps: true
});

refundRequestSchema.index({ orderId: 1 });
refundRequestSchema.index({ memberId: 1 });
refundRequestSchema.index({ status: 1 });
refundRequestSchema.index({ createdAt: -1 });

module.exports = mongoose.model('RefundRequest', refundRequestSchema);
