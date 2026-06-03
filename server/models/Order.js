const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema({
  orderNumber: {
    type: String,
    required: true,
    unique: true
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
    quantity: Number,
    subtotal: Number
  }],
  totalAmount: {
    type: Number,
    required: true
  },
  status: {
    type: String,
    enum: ['pending_payment', 'pending', 'confirmed', 'preparing', 'ready', 'served', 'completed', 'cancelled', 'refunded'],
    default: 'pending_payment'
  },
  remark: {
    type: String,
    default: ''
  },
  paymentStatus: {
    type: String,
    enum: ['unpaid', 'paid', 'refunded'],
    default: 'unpaid'
  },
  paymentExpireAt: {
    type: Date,
    required: true
  },
  paidAt: Date,
  cancelledAt: Date,
  cancelledReason: String,
  completedAt: Date
}, {
  timestamps: true
});

orderSchema.index({ paymentExpireAt: 1 }, { expireAfterSeconds: 0 });
orderSchema.index({ status: 1 });
orderSchema.index({ tableId: 1 });
orderSchema.index({ orderNumber: 1 });

module.exports = mongoose.model('Order', orderSchema);
