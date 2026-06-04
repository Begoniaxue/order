const mongoose = require('mongoose');

const pointsRecordSchema = new mongoose.Schema({
  memberId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Member',
    required: true
  },
  type: {
    type: String,
    enum: ['earn', 'spend', 'expire', 'adjust', 'gift'],
    required: true
  },
  points: {
    type: Number,
    required: true
  },
  pointsBefore: {
    type: Number,
    required: true,
    min: 0
  },
  pointsAfter: {
    type: Number,
    required: true,
    min: 0
  },
  sourceType: {
    type: String,
    enum: ['order', 'recharge', 'signin', 'activity', 'exchange', 'refund', 'adjust', 'register'],
    required: true
  },
  sourceId: {
    type: String,
    default: ''
  },
  description: {
    type: String,
    default: ''
  },
  operatorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Admin',
    default: null
  },
  expireAt: {
    type: Date,
    default: null
  }
}, {
  timestamps: true
});

pointsRecordSchema.index({ memberId: 1 });
pointsRecordSchema.index({ type: 1 });
pointsRecordSchema.index({ sourceType: 1 });
pointsRecordSchema.index({ createdAt: -1 });

module.exports = mongoose.model('PointsRecord', pointsRecordSchema);
