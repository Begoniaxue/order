const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema({
  orderNumber: {
    type: String,
    required: true,
    unique: true
  },
  parentOrderId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Order',
    default: null
  },
  orderType: {
    type: String,
    enum: ['main', 'addon'],
    default: 'main'
  },
  tableId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Table',
    required: true
  },
  tableNumber: {
    type: String,
    required: true
  },
  memberId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Member',
    default: null
  },
  groupOrderId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'GroupOrder',
    default: null
  },
  items: [{
    dishId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Dish',
      required: true
    },
    dishName: String,
    dishImage: String,
    specName: String,
    price: Number,
    originalPrice: Number,
    isMemberPrice: {
      type: Boolean,
      default: false
    },
    quantity: Number,
    subtotal: Number,
    remark: {
      type: String,
      default: ''
    },
    itemStatus: {
      type: String,
      enum: ['pending', 'preparing', 'ready', 'served', 'refunded', 'refunding'],
      default: 'pending'
    },
    refundRequestId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'RefundRequest',
      default: null
    },
    addedBy: {
      type: String,
      default: ''
    }
  }],
  totalAmount: {
    type: Number,
    required: true
  },
  originalAmount: {
    type: Number,
    default: 0
  },
  discountAmount: {
    type: Number,
    default: 0
  },
  memberDiscount: {
    type: Number,
    default: 0
  },
  couponId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Coupon',
    default: null
  },
  couponDiscount: {
    type: Number,
    default: 0
  },
  pointsDeducted: {
    type: Number,
    default: 0
  },
  pointsDiscount: {
    type: Number,
    default: 0
  },
  useBalance: {
    type: Boolean,
    default: false
  },
  balanceAmount: {
    type: Number,
    default: 0
  },
  payAmount: {
    type: Number,
    default: 0
  },
  earnedPoints: {
    type: Number,
    default: 0
  },
  status: {
    type: String,
    enum: ['pending_payment', 'pending', 'confirmed', 'preparing', 'ready', 'served', 'completed', 'cancelled', 'refunded', 'partial_refunded'],
    default: 'pending_payment'
  },
  remark: {
    type: String,
    default: ''
  },
  paymentStatus: {
    type: String,
    enum: ['unpaid', 'paid', 'partial_refunded', 'refunded'],
    default: 'unpaid'
  },
  paymentMethod: {
    type: String,
    enum: ['wechat', 'alipay', 'balance', 'cash', 'card', 'mix'],
    default: 'wechat'
  },
  paymentExpireAt: {
    type: Date,
    required: true
  },
  paidAt: Date,
  cancelledAt: Date,
  cancelledReason: String,
  completedAt: Date,
  refundedAt: Date,
  refundAmount: {
    type: Number,
    default: 0
  },
  addonOrders: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Order'
  }]
}, {
  timestamps: true
});

orderSchema.index({ paymentExpireAt: 1 }, { expireAfterSeconds: 0 });
orderSchema.index({ status: 1 });
orderSchema.index({ tableId: 1 });
orderSchema.index({ orderNumber: 1 });
orderSchema.index({ memberId: 1 });
orderSchema.index({ parentOrderId: 1 });
orderSchema.index({ groupOrderId: 1 });

module.exports = mongoose.model('Order', orderSchema);
