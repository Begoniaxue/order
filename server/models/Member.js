const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const memberSchema = new mongoose.Schema({
  memberNo: {
    type: String,
    unique: true,
    required: true
  },
  phone: {
    type: String,
    required: true,
    unique: true,
    match: /^1[3-9]\d{9}$/
  },
  password: {
    type: String,
    default: ''
  },
  nickname: {
    type: String,
    default: ''
  },
  avatar: {
    type: String,
    default: ''
  },
  gender: {
    type: String,
    enum: ['male', 'female', 'unknown'],
    default: 'unknown'
  },
  levelId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'MemberLevel',
    default: null
  },
  levelName: {
    type: String,
    default: '普通会员'
  },
  balance: {
    type: Number,
    default: 0,
    min: 0
  },
  totalRecharge: {
    type: Number,
    default: 0,
    min: 0
  },
  points: {
    type: Number,
    default: 0,
    min: 0
  },
  totalPoints: {
    type: Number,
    default: 0,
    min: 0
  },
  totalConsumption: {
    type: Number,
    default: 0,
    min: 0
  },
  orderCount: {
    type: Number,
    default: 0,
    min: 0
  },
  status: {
    type: String,
    enum: ['active', 'disabled'],
    default: 'active'
  },
  birthday: {
    type: Date,
    default: null
  },
  registerSource: {
    type: String,
    enum: ['mini_program', 'manual', 'import'],
    default: 'mini_program'
  },
  lastConsumptionTime: {
    type: Date,
    default: null
  },
  lastLoginTime: {
    type: Date,
    default: null
  },
  remark: {
    type: String,
    default: ''
  }
}, {
  timestamps: true
});

memberSchema.pre('save', async function(next) {
  if (!this.isModified('password') || !this.password) return next();
  this.password = await bcrypt.hash(this.password, 10);
  next();
});

memberSchema.methods.comparePassword = async function(candidatePassword) {
  if (!this.password) return false;
  return bcrypt.compare(candidatePassword, this.password);
};

memberSchema.index({ phone: 1 });
memberSchema.index({ memberNo: 1 });
memberSchema.index({ status: 1 });
memberSchema.index({ levelId: 1 });

module.exports = mongoose.model('Member', memberSchema);
