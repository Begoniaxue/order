const mongoose = require('mongoose');

const tableSchema = new mongoose.Schema({
  tableNumber: {
    type: String,
    required: true,
    unique: true
  },
  name: {
    type: String,
    default: ''
  },
  seatCount: {
    type: Number,
    default: 4
  },
  status: {
    type: String,
    enum: ['free', 'occupied'],
    default: 'free'
  },
  qrCode: {
    type: String,
    default: ''
  },
  qrCodeUrl: {
    type: String,
    default: ''
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Table', tableSchema);
