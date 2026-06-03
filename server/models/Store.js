const mongoose = require('mongoose');

const storeSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    default: '美味餐厅'
  },
  description: {
    type: String,
    default: ''
  },
  businessHours: {
    type: String,
    default: '10:00 - 22:00'
  },
  phone: {
    type: String,
    default: ''
  },
  address: {
    type: String,
    default: ''
  },
  coverImage: {
    type: String,
    default: ''
  },
  status: {
    type: String,
    enum: ['open', 'closed'],
    default: 'open'
  },
  orderConfig: {
    paymentTimeout: {
      type: Number,
      default: 30
    },
    autoCompleteTime: {
      type: Number,
      default: 1440
    }
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Store', storeSchema);
