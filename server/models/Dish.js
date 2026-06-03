const mongoose = require('mongoose');

const dishSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true
  },
  categoryId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Category',
    required: true
  },
  image: {
    type: String,
    default: ''
  },
  price: {
    type: Number,
    required: true,
    min: 0
  },
  description: {
    type: String,
    default: ''
  },
  ingredients: {
    type: String,
    default: ''
  },
  tags: [{
    type: String
  }],
  specs: [{
    name: String,
    price: Number,
    stock: Number
  }],
  status: {
    type: String,
    enum: ['on', 'off', 'sold_out'],
    default: 'on'
  },
  isRecommended: {
    type: Boolean,
    default: false
  },
  stock: {
    type: Number,
    default: 999
  },
  sort: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Dish', dishSchema);
