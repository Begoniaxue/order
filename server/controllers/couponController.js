const CouponTemplate = require('../models/CouponTemplate');
const Coupon = require('../models/Coupon');
const Member = require('../models/Member');
const PointsRecord = require('../models/PointsRecord');

const generateCouponCode = () => {
  return 'CP' + Math.random().toString(36).substring(2, 10).toUpperCase();
};

exports.getTemplates = async (req, res) => {
  try {
    const { status, isPointsExchange } = req.query;
    const query = {};

    if (status) {
      query.status = status;
    }

    if (isPointsExchange !== undefined) {
      query.isPointsExchange = isPointsExchange === 'true';
    }

    const templates = await CouponTemplate.find(query)
      .populate('dishIds')
      .populate('categoryIds')
      .sort({ sort: 1, createdAt: -1 });

    res.json(templates);
  } catch (error) {
    console.error('获取优惠券模板失败:', error);
    res.status(500).json({ message: '获取优惠券模板失败', error: error.message });
  }
};

exports.createTemplate = async (req, res) => {
  try {
    const { name, type, value, minAmount, dishIds, categoryIds, validType, validDays, startTime, endTime, totalCount, perMemberLimit, pointsRequired, isPointsExchange, description, useInstructions, sort } = req.body;

    if (!name || !type || !value) {
      return res.status(400).json({ message: '请填写必要信息' });
    }

    const template = new CouponTemplate({
      name,
      type,
      value,
      minAmount: minAmount || 0,
      dishIds: dishIds || [],
      categoryIds: categoryIds || [],
      validType: validType || 'fixed',
      validDays: validDays || 0,
      startTime: startTime || null,
      endTime: endTime || null,
      totalCount: totalCount || 0,
      perMemberLimit: perMemberLimit || 1,
      pointsRequired: pointsRequired || 0,
      isPointsExchange: isPointsExchange || false,
      description: description || '',
      useInstructions: useInstructions || '',
      sort: sort || 0
    });

    await template.save();

    res.status(201).json(template);
  } catch (error) {
    console.error('创建优惠券模板失败:', error);
    res.status(500).json({ message: '创建失败', error: error.message });
  }
};

exports.updateTemplate = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    const template = await CouponTemplate.findByIdAndUpdate(
      id,
      updateData,
      { new: true }
    );

    if (!template) {
      return res.status(404).json({ message: '优惠券模板不存在' });
    }

    res.json(template);
  } catch (error) {
    console.error('更新优惠券模板失败:', error);
    res.status(500).json({ message: '更新失败', error: error.message });
  }
};

exports.deleteTemplate = async (req, res) => {
  try {
    const { id } = req.params;

    const template = await CouponTemplate.findByIdAndDelete(id);
    if (!template) {
      return res.status(404).json({ message: '优惠券模板不存在' });
    }

    res.json({ message: '删除成功' });
  } catch (error) {
    console.error('删除优惠券模板失败:', error);
    res.status(500).json({ message: '删除失败', error: error.message });
  }
};

exports.getCoupons = async (req, res) => {
  try {
    const memberId = req.member._id;
    const { status } = req.query;
    const query = { memberId };

    if (status) {
      query.status = status;
    }

    const coupons = await Coupon.find(query)
      .populate('templateId')
      .sort({ createdAt: -1 });

    res.json(coupons);
  } catch (error) {
    console.error('获取优惠券失败:', error);
    res.status(500).json({ message: '获取优惠券失败', error: error.message });
  }
};

exports.getAllCoupons = async (req, res) => {
  try {
    const { memberId, status, page = 1, limit = 20 } = req.query;
    const query = {};

    if (memberId) {
      query.memberId = memberId;
    }

    if (status) {
      query.status = status;
    }

    const coupons = await Coupon.find(query)
      .populate('memberId')
      .populate('templateId')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    const total = await Coupon.countDocuments(query);

    res.json({
      coupons,
      total,
      page: parseInt(page),
      limit: parseInt(limit),
      totalPages: Math.ceil(total / limit)
    });
  } catch (error) {
    console.error('获取优惠券列表失败:', error);
    res.status(500).json({ message: '获取优惠券列表失败', error: error.message });
  }
};

exports.exchangeCoupon = async (req, res) => {
  try {
    const memberId = req.member._id;
    const { templateId } = req.body;

    const member = await Member.findById(memberId);
    if (!member) {
      return res.status(404).json({ message: '会员不存在' });
    }

    const template = await CouponTemplate.findById(templateId);
    if (!template || template.status !== 'active') {
      return res.status(400).json({ message: '优惠券不存在或已下架' });
    }

    if (!template.isPointsExchange) {
      return res.status(400).json({ message: '该优惠券不能用积分兑换' });
    }

    if (member.points < template.pointsRequired) {
      return res.status(400).json({ message: '积分不足' });
    }

    if (template.perMemberLimit > 0) {
      const count = await Coupon.countDocuments({
        memberId,
        templateId,
        source: 'points_exchange'
      });
      if (count >= template.perMemberLimit) {
        return res.status(400).json({ message: '已达到兑换上限' });
      }
    }

    const now = new Date();
    if (template.totalCount > 0 && template.usedCount >= template.totalCount) {
      return res.status(400).json({ message: '优惠券已兑换完' });
    }

    if (template.validType === 'fixed') {
      if (template.startTime && template.startTime > now) {
        return res.status(400).json({ message: '兑换活动未开始' });
      }
      if (template.endTime && template.endTime < now) {
        return res.status(400).json({ message: '兑换活动已结束' });
      }
    }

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
      source: 'points_exchange',
      startTime,
      endTime,
      description: template.description
    });

    await coupon.save();

    const pointsBefore = member.points;
    member.points -= template.pointsRequired;
    await member.save();

    const pointsRecord = new PointsRecord({
      memberId,
      type: 'spend',
      points: template.pointsRequired,
      pointsBefore,
      pointsAfter: member.points,
      sourceType: 'exchange',
      sourceId: coupon._id.toString(),
      description: `积分兑换${template.name}`
    });
    await pointsRecord.save();

    template.usedCount += 1;
    await template.save();

    res.json({
      message: '兑换成功',
      coupon,
      points: member.points
    });
  } catch (error) {
    console.error('兑换优惠券失败:', error);
    res.status(500).json({ message: '兑换失败', error: error.message });
  }
};

exports.grantCoupon = async (req, res) => {
  try {
    const { memberId, templateId, source } = req.body;

    const member = await Member.findById(memberId);
    if (!member) {
      return res.status(404).json({ message: '会员不存在' });
    }

    const template = await CouponTemplate.findById(templateId);
    if (!template) {
      return res.status(404).json({ message: '优惠券模板不存在' });
    }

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
      source: source || 'admin_gift',
      operatorId: req.admin?._id,
      startTime,
      endTime,
      description: template.description
    });

    await coupon.save();

    res.status(201).json({
      message: '发放成功',
      coupon
    });
  } catch (error) {
    console.error('发放优惠券失败:', error);
    res.status(500).json({ message: '发放失败', error: error.message });
  }
};

exports.useCoupon = async (req, res) => {
  try {
    const memberId = req.member._id;
    const { couponId, orderId, orderAmount } = req.body;

    const coupon = await Coupon.findOne({
      _id: couponId,
      memberId,
      status: 'unused'
    });

    if (!coupon) {
      return res.status(400).json({ message: '优惠券不存在或已使用' });
    }

    const now = new Date();
    if (coupon.startTime > now || coupon.endTime < now) {
      return res.status(400).json({ message: '优惠券不在有效期内' });
    }

    if (orderAmount < coupon.minAmount) {
      return res.status(400).json({ message: `订单金额需满${coupon.minAmount}元才能使用` });
    }

    let discountAmount = 0;
    if (coupon.type === 'amount') {
      discountAmount = coupon.value;
    } else if (coupon.type === 'discount') {
      discountAmount = orderAmount * (100 - coupon.value) / 100;
    }

    coupon.status = 'used';
    coupon.usedOrderId = orderId;
    coupon.usedAt = new Date();
    await coupon.save();

    res.json({
      message: '优惠券使用成功',
      discountAmount
    });
  } catch (error) {
    console.error('使用优惠券失败:', error);
    res.status(500).json({ message: '使用失败', error: error.message });
  }
};

exports.getExchangeMall = async (req, res) => {
  try {
    const now = new Date();
    const templates = await CouponTemplate.find({
      status: 'active',
      isPointsExchange: true,
      $or: [
        { startTime: { $lte: now }, endTime: { $gte: now } },
        { validType: 'relative' }
      ]
    })
      .populate('dishIds')
      .populate('categoryIds')
      .sort({ sort: 1 });

    const dishes = await require('../models/Dish').find({
      status: 'on',
      isPointsExchange: true
    });

    res.json({
      coupons: templates,
      dishes
    });
  } catch (error) {
    console.error('获取积分商城失败:', error);
    res.status(500).json({ message: '获取积分商城失败', error: error.message });
  }
};

exports.exchangeDish = async (req, res) => {
  try {
    const memberId = req.member._id;
    const { dishId } = req.body;

    const member = await Member.findById(memberId);
    if (!member) {
      return res.status(404).json({ message: '会员不存在' });
    }

    const Dish = require('../models/Dish');
    const dish = await Dish.findById(dishId);
    if (!dish || !dish.isPointsExchange) {
      return res.status(400).json({ message: '菜品不存在或不能兑换' });
    }

    if (member.points < dish.pointsRequired) {
      return res.status(400).json({ message: '积分不足' });
    }

    const template = await CouponTemplate.findOne({ dishIds: dishId, isPointsExchange: true });
    if (!template) {
      return res.status(400).json({ message: '兑换配置错误' });
    }

    const coupon = new Coupon({
      memberId,
      templateId: template._id,
      name: `${dish.name}兑换券`,
      type: 'free_dish',
      value: dish.price,
      minAmount: 0,
      code: generateCouponCode(),
      source: 'points_exchange',
      startTime: new Date(),
      endTime: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      description: `积分兑换${dish.name}`
    });

    await coupon.save();

    const pointsBefore = member.points;
    member.points -= dish.pointsRequired;
    await member.save();

    const pointsRecord = new PointsRecord({
      memberId,
      type: 'spend',
      points: dish.pointsRequired,
      pointsBefore,
      pointsAfter: member.points,
      sourceType: 'exchange',
      sourceId: coupon._id.toString(),
      description: `积分兑换${dish.name}`
    });
    await pointsRecord.save();

    res.json({
      message: '兑换成功',
      coupon,
      points: member.points
    });
  } catch (error) {
    console.error('兑换菜品失败:', error);
    res.status(500).json({ message: '兑换失败', error: error.message });
  }
};
