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
  memberPrice: {
    type: Number,
    default: null,
    min: 0
  },
  memberLevelId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'MemberLevel',
    default: null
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
    memberPrice: Number,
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
  isMemberOnly: {
    type: Boolean,
    default: false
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

dishSchema.index({ categoryId: 1 });
dishSchema.index({ status: 1 });
dishSchema.index({ isMemberOnly: 1 });
dishSchema.index({ isPointsExchange: 1 });

module.exports = mongoose.model('Dish', dishSchema);
