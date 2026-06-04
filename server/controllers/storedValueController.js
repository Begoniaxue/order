const StoredValueActivity = require('../models/StoredValueActivity');
const StoredValueRecord = require('../models/StoredValueRecord');
const Member = require('../models/Member');
const PointsRecord = require('../models/PointsRecord');
const Coupon = require('../models/Coupon');
const CouponTemplate = require('../models/CouponTemplate');

const generateOrderNo = () => {
  const date = new Date();
  const year = date.getFullYear().toString().slice(-2);
  const month = (date.getMonth() + 1).toString().padStart(2, '0');
  const day = date.getDate().toString().padStart(2, '0');
  const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
  return `SV${year}${month}${random}`;
};

const generateCouponCode = () => {
  return 'CP' + Math.random().toString(36).substring(2, 10).toUpperCase();
};

exports.getActivities = async (req, res) => {
  try {
    const { status, available } = req.query;
    const query = {};

    if (status) {
      query.status = status;
    }

    if (available === 'true') {
      const now = new Date();
      query.status = 'active';
      query.startTime = { $lte: now };
      query.endTime = { $gte: now };
    }

    const activities = await StoredValueActivity.find(query)
      .populate('giftCouponIds')
      .sort({ sort: 1, createdAt: -1 });

    res.json(activities);
  } catch (error) {
    console.error('获取储值活动失败:', error);
    res.status(500).json({ message: '获取储值活动失败', error: error.message });
  }
};

exports.createActivity = async (req, res) => {
  try {
    const { name, rechargeAmount, giftAmount, giftPoints, giftCouponIds, description, startTime, endTime, perMemberLimit, totalLimit, sort } = req.body;

    if (!name || !rechargeAmount || !startTime || !endTime) {
      return res.status(400).json({ message: '请填写必要信息' });
    }

    const activity = new StoredValueActivity({
      name,
      rechargeAmount,
      giftAmount: giftAmount || 0,
      giftPoints: giftPoints || 0,
      giftCouponIds: giftCouponIds || [],
      description: description || '',
      startTime,
      endTime,
      perMemberLimit: perMemberLimit || 0,
      totalLimit: totalLimit || 0,
      sort: sort || 0
    });

    await activity.save();

    res.status(201).json(activity);
  } catch (error) {
    console.error('创建储值活动失败:', error);
    res.status(500).json({ message: '创建失败', error: error.message });
  }
};

exports.updateActivity = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    const activity = await StoredValueActivity.findByIdAndUpdate(
      id,
      updateData,
      { new: true }
    );

    if (!activity) {
      return res.status(404).json({ message: '活动不存在' });
    }

    res.json(activity);
  } catch (error) {
    console.error('更新储值活动失败:', error);
    res.status(500).json({ message: '更新失败', error: error.message });
  }
};

exports.deleteActivity = async (req, res) => {
  try {
    const { id } = req.params;

    const activity = await StoredValueActivity.findByIdAndDelete(id);
    if (!activity) {
      return res.status(404).json({ message: '活动不存在' });
    }

    res.json({ message: '删除成功' });
  } catch (error) {
    console.error('删除储值活动失败:', error);
    res.status(500).json({ message: '删除失败', error: error.message });
  }
};

exports.recharge = async (req, res) => {
  try {
    const memberId = req.member._id;
    const { activityId, rechargeAmount, paymentMethod } = req.body;

    const member = await Member.findById(memberId);
    if (!member) {
      return res.status(404).json({ message: '会员不存在' });
    }

    let giftAmount = 0;
    let giftPoints = 0;
    let giftCouponIds = [];

    if (activityId) {
      const activity = await StoredValueActivity.findById(activityId);
      if (!activity || activity.status !== 'active') {
        return res.status(400).json({ message: '活动不存在或已结束' });
      }

      const now = new Date();
      if (activity.startTime > now || activity.endTime < now) {
        return res.status(400).json({ message: '活动不在有效期内' });
      }

      if (activity.perMemberLimit > 0) {
        const memberCount = await StoredValueRecord.countDocuments({
          memberId,
          activityId,
          paymentStatus: 'paid'
        });
        if (memberCount >= activity.perMemberLimit) {
          return res.status(400).json({ message: '您已达到该活动充值次数上限' });
        }
      }

      if (activity.totalLimit > 0 && activity.currentCount >= activity.totalLimit) {
        return res.status(400).json({ message: '该活动已达到总次数上限' });
      }

      if (rechargeAmount !== activity.rechargeAmount) {
        return res.status(400).json({ message: '充值金额与活动不匹配' });
      }

      giftAmount = activity.giftAmount;
      giftPoints = activity.giftPoints;
      giftCouponIds = activity.giftCouponIds;

      activity.currentCount += 1;
      await activity.save();
    }

    const balanceBefore = member.balance;
    const balanceAfter = balanceBefore + rechargeAmount + giftAmount;

    const record = new StoredValueRecord({
      memberId,
      activityId: activityId || null,
      orderNo: generateOrderNo(),
      rechargeAmount,
      giftAmount,
      giftPoints,
      balanceBefore,
      balanceAfter,
      paymentMethod: paymentMethod || 'wechat'
    });

    await record.save();

    member.balance = balanceAfter;
    member.totalRecharge += rechargeAmount;
    member.points += giftPoints;
    member.totalPoints += giftPoints;
    await member.save();

    if (giftPoints > 0) {
      const pointsRecord = new PointsRecord({
        memberId,
        type: 'earn',
        points: giftPoints,
        pointsBefore: member.points - giftPoints,
        pointsAfter: member.points,
        sourceType: 'recharge',
        sourceId: record._id.toString(),
        description: '储值赠送积分'
      });
      await pointsRecord.save();
    }

    for (const templateId of giftCouponIds) {
      const template = await CouponTemplate.findById(templateId);
      if (template) {
        let startTime, endTime;
        if (template.validType === 'relative') {
          startTime = new Date();
          endTime = new Date(Date.now() + template.validDays * 24 * 60 * 60 * 1000);
        } else {
          startTime = template.startTime || new Date();
          endTime = template.endTime || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
        }

        const coupon = new Coupon({
          memberId,
          templateId: template._id,
          name: template.name,
          type: template.type,
          value: template.value,
          minAmount: template.minAmount,
          code: generateCouponCode(),
          source: 'recharge',
          sourceId: record._id.toString(),
          startTime,
          endTime,
          description: template.description
        });
        await coupon.save();
      }
    }

    record.paymentStatus = 'paid';
    record.paidAt = new Date();
    await record.save();

    res.json({
      message: '充值成功',
      record,
      balance: member.balance,
      points: member.points
    });
  } catch (error) {
    console.error('储值失败:', error);
    res.status(500).json({ message: '储值失败', error: error.message });
  }
};

exports.getRecords = async (req, res) => {
  try {
    const memberId = req.member?._id;
    const { page = 1, limit = 20 } = req.query;

    const records = await StoredValueRecord.find({ memberId, paymentStatus: 'paid' })
      .populate('activityId')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    res.json({
      records,
      page: parseInt(page),
      limit: parseInt(limit)
    });
  } catch (error) {
    console.error('获取储值记录失败:', error);
    res.status(500).json({ message: '获取储值记录失败', error: error.message });
  }
};

exports.getAllRecords = async (req, res) => {
  try {
    const { memberId, status, page = 1, limit = 20 } = req.query;
    const query = {};

    if (memberId) {
      query.memberId = memberId;
    }

    if (status) {
      query.paymentStatus = status;
    }

    const records = await StoredValueRecord.find(query)
      .populate('memberId')
      .populate('activityId')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    const total = await StoredValueRecord.countDocuments(query);

    res.json({
      records,
      total,
      page: parseInt(page),
      limit: parseInt(limit),
      totalPages: Math.ceil(total / limit)
    });
  } catch (error) {
    console.error('获取储值记录失败:', error);
    res.status(500).json({ message: '获取储值记录失败', error: error.message });
  }
};
