const mongoose = require('mongoose');

const groupOrderSchema = new mongoose.Schema({
  groupNo: {
    type: String,
    unique: true,
    required: true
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
  orderId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Order',
    default: null
  },
  creatorId: {
    type: String,
    required: true
  },
  creatorPhone: {
    type: String,
    default: ''
  },
  members: [{
    id: {
      type: String,
      required: true
    },
    nickname: {
      type: String,
      default: ''
    },
    avatar: {
      type: String,
      default: ''
    },
    joinedAt: {
      type: Date,
      default: Date.now
    },
    isSettled: {
      type: Boolean,
      default: false
    },
    settleAmount: {
      type: Number,
      default: 0,
      min: 0
    }
  }],
  items: [{
    dishId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Dish',
      required: true
    },
    dishName: {
      type: String,
      required: true
    },
    dishImage: {
      type: String,
      default: ''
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
    remark: {
      type: String,
      default: ''
    },
    addedBy: {
      type: String,
      required: true
    }
  }],
  totalAmount: {
    type: Number,
    default: 0,
    min: 0
  },
  status: {
    type: String,
    enum: ['ordering', 'settling', 'completed', 'cancelled'],
    default: 'ordering'
  },
  settleType: {
    type: String,
    enum: ['single', 'aa'],
    default: 'single'
  },
  closedAt: {
    type: Date,
    default: null
  },
  expireAt: {
    type: Date,
    required: true
  }
}, {
  timestamps: true
});

groupOrderSchema.index({ groupNo: 1 });
groupOrderSchema.index({ tableId: 1 });
groupOrderSchema.index({ status: 1 });
groupOrderSchema.index({ 'members.id': 1 });
groupOrderSchema.index({ expireAt: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.model('GroupOrder', groupOrderSchema);
