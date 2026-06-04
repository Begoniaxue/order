const mongoose = require('mongoose');

const memberLevelSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    unique: true
  },
  level: {
    type: Number,
    required: true,
    unique: true,
    min: 1
  },
  minPoints: {
    type: Number,
    default: 0,
    min: 0
  },
  minConsumption: {
    type: Number,
    default: 0,
    min: 0
  },
  discount: {
    type: Number,
    default: 100,
    min: 1,
    max: 100
  },
  pointsMultiplier: {
    type: Number,
    default: 1,
    min: 0.1
  },
  birthdayGift: {
    type: String,
    default: ''
  },
  benefits: [{
    type: String
  }],
  bgColor: {
    type: String,
    default: '#ff6b35'
  },
  isDefault: {
    type: Boolean,
    default: false
  },
  status: {
    type: String,
    enum: ['active', 'disabled'],
    default: 'active'
  },
  description: {
    type: String,
    default: ''
  }
}, {
  timestamps: true
});

memberLevelSchema.index({ level: 1 });
memberLevelSchema.index({ status: 1 });

module.exports = mongoose.model('MemberLevel', memberLevelSchema);
