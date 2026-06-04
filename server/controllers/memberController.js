const jwt = require('jsonwebtoken');
const Member = require('../models/Member');
const MemberLevel = require('../models/MemberLevel');
const PointsRecord = require('../models/PointsRecord');
const Coupon = require('../models/Coupon');

const generateMemberNo = () => {
  const date = new Date();
  const year = date.getFullYear().toString().slice(-2);
  const random = Math.floor(Math.random() * 1000000).toString().padStart(6, '0');
  return `M${year}${random}`;
};

const generateCouponCode = () => {
  return 'CP' + Math.random().toString(36).substring(2, 10).toUpperCase();
};

exports.register = async (req, res) => {
  try {
    const { phone, password, nickname, avatar, gender, birthday } = req.body;

    if (!phone || !/^1[3-9]\d{9}$/.test(phone)) {
      return res.status(400).json({ message: '请输入有效的手机号' });
    }

    const existingMember = await Member.findOne({ phone });
    if (existingMember) {
      return res.status(400).json({ message: '该手机号已注册' });
    }

    const defaultLevel = await MemberLevel.findOne({ isDefault: true, status: 'active' });

    const member = new Member({
      memberNo: generateMemberNo(),
      phone,
      password: password || '',
      nickname: nickname || `会员${phone.slice(-4)}`,
      avatar: avatar || '',
      gender: gender || 'unknown',
      birthday: birthday || null,
      levelId: defaultLevel?._id || null,
      levelName: defaultLevel?.name || '普通会员',
      registerSource: 'mini_program',
      lastLoginTime: new Date()
    });

    await member.save();

    const pointsRecord = new PointsRecord({
      memberId: member._id,
      type: 'earn',
      points: 100,
      pointsBefore: 0,
      pointsAfter: 100,
      sourceType: 'register',
      description: '注册赠送积分'
    });
    await pointsRecord.save();

    member.points = 100;
    member.totalPoints = 100;
    await member.save();

    const token = jwt.sign(
      { memberId: member._id, phone: member.phone, role: 'member' },
      process.env.JWT_SECRET,
      { expiresIn: '30d' }
    );

    res.status(201).json({
      token,
      member: {
      _id: member._id,
      memberNo: member.memberNo,
      phone: member.phone,
      nickname: member.nickname,
      avatar: member.avatar,
      levelName: member.levelName,
      balance: member.balance,
      points: member.points
      }
    });
  } catch (error) {
    console.error('会员注册失败:', error);
    res.status(500).json({ message: '注册失败', error: error.message });
  }
};

exports.login = async (req, res) => {
  try {
    const { phone, password } = req.body;

    if (!phone) {
      return res.status(400).json({ message: '请输入手机号' });
    }

    let member = await Member.findOne({ phone, status: 'active' });

    if (!member) {
      return res.status(404).json({ message: '会员不存在' });
    }

    if (password && member.password) {
      const isMatch = await member.comparePassword(password);
      if (!isMatch) {
        return res.status(401).json({ message: '密码错误' });
      }
    }

    member.lastLoginTime = new Date();
    await member.save();

    const token = jwt.sign(
      { memberId: member._id, phone: member.phone, role: 'member' },
      process.env.JWT_SECRET,
      { expiresIn: '30d' }
    );

    res.json({
      token,
      member: {
        _id: member._id,
        memberNo: member.memberNo,
        phone: member.phone,
        nickname: member.nickname,
        avatar: member.avatar,
        levelName: member.levelName,
        levelId: member.levelId,
        balance: member.balance,
        points: member.points
      }
    });
  } catch (error) {
    console.error('会员登录失败:', error);
    res.status(500).json({ message: '登录失败', error: error.message });
  }
};

exports.quickLogin = async (req, res) => {
  try {
    const { phone } = req.body;

    if (!phone || !/^1[3-9]\d{9}$/.test(phone)) {
      return res.status(400).json({ message: '请输入有效的手机号' });
    }

    let member = await Member.findOne({ phone, status: 'active' });

    if (member) {
      member.lastLoginTime = new Date();
      await member.save();
    } else {
      const defaultLevel = await MemberLevel.findOne({ isDefault: true, status: 'active' });

      member = new Member({
        memberNo: generateMemberNo(),
        phone,
        nickname: `会员${phone.slice(-4)}`,
        levelId: defaultLevel?._id || null,
        levelName: defaultLevel?.name || '普通会员',
        registerSource: 'mini_program',
        lastLoginTime: new Date()
      });

      await member.save();

      const pointsRecord = new PointsRecord({
        memberId: member._id,
        type: 'earn',
        points: 100,
        pointsBefore: 0,
        pointsAfter: 100,
        sourceType: 'register',
        description: '注册赠送积分'
      });
      await pointsRecord.save();

      member.points = 100;
      member.totalPoints = 100;
      await member.save();
    }

    const token = jwt.sign(
      { memberId: member._id, phone: member.phone, role: 'member' },
      process.env.JWT_SECRET,
      { expiresIn: '30d' }
    );

    res.json({
      token,
      member: {
        _id: member._id,
        memberNo: member.memberNo,
        phone: member.phone,
        nickname: member.nickname,
        avatar: member.avatar,
        levelName: member.levelName,
        levelId: member.levelId,
        balance: member.balance,
        points: member.points,
        isNew: !member.password
      }
    });
  } catch (error) {
    console.error('快捷登录失败:', error);
    res.status(500).json({ message: '登录失败', error: error.message });
  }
};

exports.getProfile = async (req, res) => {
  try {
    const memberId = req.member?._id || req.params.id;

    const member = await Member.findById(memberId);
    if (!member) {
      return res.status(404).json({ message: '会员不存在' });
    }

    const couponCount = await Coupon.countDocuments({
      memberId,
      status: 'unused',
      endTime: { $gt: new Date() }
    });

    res.json({
      _id: member._id,
      memberNo: member.memberNo,
      phone: member.phone,
      nickname: member.nickname,
      avatar: member.avatar,
      gender: member.gender,
      levelId: member.levelId,
      levelName: member.levelName,
      balance: member.balance,
      totalRecharge: member.totalRecharge,
      points: member.points,
      totalPoints: member.totalPoints,
      totalConsumption: member.totalConsumption,
      orderCount: member.orderCount,
      birthday: member.birthday,
      couponCount,
      lastConsumptionTime: member.lastConsumptionTime,
      lastLoginTime: member.lastLoginTime,
      registerSource: member.registerSource,
      createdAt: member.createdAt
    });
  } catch (error) {
    console.error('获取会员信息失败:', error);
    res.status(500).json({ message: '获取会员信息失败', error: error.message });
  }
};

exports.updateProfile = async (req, res) => {
  try {
    const memberId = req.member._id;
    const { nickname, avatar, gender, birthday } = req.body;

    const member = await Member.findByIdAndUpdate(
      memberId,
      { nickname, avatar, gender, birthday },
      { new: true }
    );

    if (!member) {
      return res.status(404).json({ message: '会员不存在' });
    }

    res.json({
      _id: member._id,
      nickname: member.nickname,
      avatar: member.avatar,
      gender: member.gender,
      birthday: member.birthday
    });
  } catch (error) {
    console.error('更新会员信息失败:', error);
    res.status(500).json({ message: '更新失败', error: error.message });
  }
};

exports.getMembers = async (req, res) => {
  try {
    const { keyword, levelId, status, page = 1, limit = 20 } = req.query;
    const query = {};

    if (keyword) {
      query.$or = [
        { phone: { $regex: keyword } },
        { memberNo: { $regex: keyword } },
        { nickname: { $regex: keyword } }
      ];
    }

    if (levelId) {
      query.levelId = levelId;
    }

    if (status) {
      query.status = status;
    }

    const members = await Member.find(query)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    const total = await Member.countDocuments(query);

    res.json({
      members,
      total,
      page: parseInt(page),
      limit: parseInt(limit),
      totalPages: Math.ceil(total / limit)
    });
  } catch (error) {
    console.error('获取会员列表失败:', error);
    res.status(500).json({ message: '获取会员列表失败', error: error.message });
  }
};

exports.adjustBalance = async (req, res) => {
  try {
    const { id } = req.params;
    const { amount, type, reason } = req.body;

    const member = await Member.findById(id);
    if (!member) {
      return res.status(404).json({ message: '会员不存在' });
    }

    const balanceBefore = member.balance;
    let balanceAfter;

    if (type === 'add') {
      balanceAfter = balanceBefore + amount;
    } else if (type === 'subtract') {
      if (balanceBefore < amount) {
        return res.status(400).json({ message: '余额不足' });
      }
      balanceAfter = balanceBefore - amount;
    } else {
      return res.status(400).json({ message: '无效的操作类型' });
    }

    member.balance = balanceAfter;
    if (type === 'add') {
      member.totalRecharge += amount;
    }
    await member.save();

    res.json({
      message: '余额调整成功',
      balance: member.balance
    });
  } catch (error) {
    console.error('调整余额失败:', error);
    res.status(500).json({ message: '调整余额失败', error: error.message });
  }
};

exports.adjustPoints = async (req, res) => {
  try {
    const { id } = req.params;
    const { points, type, reason } = req.body;

    const member = await Member.findById(id);
    if (!member) {
      return res.status(404).json({ message: '会员不存在' });
    }

    const pointsBefore = member.points;
    let pointsAfter;
    let recordType;

    if (type === 'add') {
      pointsAfter = pointsBefore + points;
      recordType = 'earn';
    } else if (type === 'subtract') {
      if (pointsBefore < points) {
        return res.status(400).json({ message: '积分不足' });
      }
      pointsAfter = pointsBefore - points;
      recordType = 'spend';
    } else {
      return res.status(400).json({ message: '无效的操作类型' });
    }

    member.points = pointsAfter;
    if (type === 'add') {
      member.totalPoints += points;
    }
    await member.save();

    const pointsRecord = new PointsRecord({
      memberId: member._id,
      type: recordType,
      points,
      pointsBefore,
      pointsAfter,
      sourceType: 'adjust',
      description: reason || '管理员调整',
      operatorId: req.admin?._id
    });
    await pointsRecord.save();

    res.json({
      message: '积分调整成功',
      points: member.points
    });
  } catch (error) {
    console.error('调整积分失败:', error);
    res.status(500).json({ message: '调整积分失败', error: error.message });
  }
};

exports.getMemberRecords = async (req, res) => {
  try {
    const memberId = req.member._id;
    const { type, page = 1, limit = 20 } = req.query;
    const query = { memberId };

    if (type) {
      query.type = type;
    }

    const records = await PointsRecord.find(query)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    res.json({
      records,
      page: parseInt(page),
      limit: parseInt(limit)
    });
  } catch (error) {
    console.error('获取积分记录失败:', error);
    res.status(500).json({ message: '获取积分记录失败', error: error.message });
  }
};

exports.getMemberOrders = async (req, res) => {
  try {
    const memberId = req.member._id;
    const Order = require('../models/Order');
    const { page = 1, limit = 20 } = req.query;

    const orders = await Order.find({ memberId, paymentStatus: 'paid' })
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    const total = await Order.countDocuments({ memberId, paymentStatus: 'paid' });

    res.json({
      orders,
      total,
      page: parseInt(page),
      limit: parseInt(limit)
    });
  } catch (error) {
    console.error('获取消费记录失败:', error);
    res.status(500).json({ message: '获取消费记录失败', error: error.message });
  }
};

exports.updateMemberStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const member = await Member.findByIdAndUpdate(
      id,
      { status },
      { new: true }
    );

    if (!member) {
      return res.status(404).json({ message: '会员不存在' });
    }

    res.json({ message: '状态更新成功', member });
  } catch (error) {
    console.error('更新会员状态失败:', error);
    res.status(500).json({ message: '更新失败', error: error.message });
  }
};

exports.checkMemberByPhone = async (req, res) => {
  try {
    const { phone } = req.params;

    const member = await Member.findOne({ phone });

    res.json({
      exists: !!member,
      member: member ? {
        _id: member._id,
        memberNo: member.memberNo,
        nickname: member.nickname,
        levelName: member.levelName
      } : null
    });
  } catch (error) {
    console.error('查询会员失败:', error);
    res.status(500).json({ message: '查询失败', error: error.message });
  }
};
