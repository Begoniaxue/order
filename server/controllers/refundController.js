const RefundRequest = require('../models/RefundRequest');
const Order = require('../models/Order');
const Member = require('../models/Member');
const PointsRecord = require('../models/PointsRecord');

exports.createRefundRequest = async (req, res) => {
  try {
    const memberId = req.member?._id;
    const { orderId, items, reason } = req.body;

    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({ message: '订单不存在' });
    }

    if (['cancelled', 'completed', 'refunded'].includes(order.status)) {
      return res.status(400).json({ message: '该订单状态不支持退菜' });
    }

    if (!items || items.length === 0) {
      return res.status(400).json({ message: '请选择要退的菜品' });
    }

    let totalRefundAmount = 0;
    const refundItems = [];

    for (const refundItem of items) {
      const orderItem = order.items.id(refundItem.orderItemId);
      if (!orderItem) {
        return res.status(400).json({ message: '菜品不存在' });
      }

      if (['refunded', 'refunding'].includes(orderItem.itemStatus)) {
        return res.status(400).json({ message: `${orderItem.dishName}已申请退款` });
      }

      if (orderItem.itemStatus === 'served') {
        return res.status(400).json({ message: `${orderItem.dishName}已上菜，不能退` });
      }

      if (refundItem.quantity > orderItem.quantity) {
        return res.status(400).json({ message: `${orderItem.dishName}退款数量超过购买数量` });
      }

      const subtotal = orderItem.price * refundItem.quantity;
      totalRefundAmount += subtotal;

      refundItems.push({
        orderItemId: refundItem.orderItemId,
        dishId: orderItem.dishId,
        dishName: orderItem.dishName,
        specName: orderItem.specName,
        price: orderItem.price,
        quantity: refundItem.quantity,
        subtotal,
        itemStatus: orderItem.itemStatus
      });

      orderItem.itemStatus = 'refunding';
    }

    const refundRequest = new RefundRequest({
      orderId,
      memberId: memberId || null,
      items: refundItems,
      totalRefundAmount,
      reason: reason || ''
    });

    await refundRequest.save();

    for (const refundItem of refundItems) {
      const orderItem = order.items.id(refundItem.orderItemId);
      if (orderItem) {
        orderItem.refundRequestId = refundRequest._id;
      }
    }

    await order.save();

    req.io.emit('refundRequestCreated', { type: 'refundRequestCreated', refundRequest });

    res.status(201).json({
      message: '退菜申请已提交，等待商家审核',
      refundRequest
    });
  } catch (error) {
    console.error('创建退菜申请失败:', error);
    res.status(500).json({ message: '申请失败', error: error.message });
  }
};

exports.getRefundRequests = async (req, res) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    const query = {};

    if (status) {
      query.status = status;
    }

    const requests = await RefundRequest.find(query)
      .populate('orderId')
      .populate('memberId')
      .populate('operatorId')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    const total = await RefundRequest.countDocuments(query);

    res.json({
      requests,
      total,
      page: parseInt(page),
      limit: parseInt(limit),
      totalPages: Math.ceil(total / limit)
    });
  } catch (error) {
    console.error('获取退菜申请失败:', error);
    res.status(500).json({ message: '获取退菜申请失败', error: error.message });
  }
};

exports.getMemberRefundRequests = async (req, res) => {
  try {
    const memberId = req.member._id;
    const { status, page = 1, limit = 20 } = req.query;
    const query = { memberId };

    if (status) {
      query.status = status;
    }

    const requests = await RefundRequest.find(query)
      .populate('orderId')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    res.json({
      requests,
      page: parseInt(page),
      limit: parseInt(limit)
    });
  } catch (error) {
    console.error('获取退菜申请失败:', error);
    res.status(500).json({ message: '获取退菜申请失败', error: error.message });
  }
};

exports.reviewRefundRequest = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, reviewRemark, refundMethod } = req.body;

    const refundRequest = await RefundRequest.findById(id);
    if (!refundRequest) {
      return res.status(404).json({ message: '退菜申请不存在' });
    }

    if (refundRequest.status !== 'pending') {
      return res.status(400).json({ message: '该申请已处理' });
    }

    if (!['approved', 'rejected'].includes(status)) {
      return res.status(400).json({ message: '无效的审核状态' });
    }

    const order = await Order.findById(refundRequest.orderId);
    if (!order) {
      return res.status(404).json({ message: '订单不存在' });
    }

    refundRequest.status = status;
    refundRequest.operatorId = req.admin?._id;
    refundRequest.reviewRemark = reviewRemark || '';
    refundRequest.reviewedAt = new Date();

    if (status === 'approved') {
      refundRequest.refundMethod = refundMethod || 'original';

      let refundAmount = 0;

      for (const refundItem of refundRequest.items) {
        const orderItem = order.items.id(refundItem.orderItemId);
        if (orderItem) {
          orderItem.itemStatus = 'refunded';
          refundAmount += refundItem.subtotal;

          const Dish = require('../models/Dish');
          await Dish.findByIdAndUpdate(refundItem.dishId, {
            $inc: { stock: refundItem.quantity }
          });
        }
      }

      order.refundAmount = (order.refundAmount || 0) + refundAmount;
      order.refundedAt = new Date();

      const refundedItems = order.items.filter(item => item.itemStatus === 'refunded').length;
      if (refundedItems === order.items.length) {
        order.status = 'refunded';
        order.paymentStatus = 'refunded';
      } else {
        order.status = 'partial_refunded';
        order.paymentStatus = 'partial_refunded';
      }

      await order.save();

      if (refundRequest.memberId) {
        const member = await Member.findById(refundRequest.memberId);
        if (member) {
          if (refundMethod === 'balance') {
            member.balance += refundAmount;
            await member.save();
          }

          if (order.earnedPoints && order.earnedPoints > 0) {
            const pointsToDeduct = Math.floor(order.earnedPoints * (refundAmount / order.totalAmount));
            if (pointsToDeduct > 0) {
              const pointsBefore = member.points;
              member.points = Math.max(0, member.points - pointsToDeduct);
              await member.save();

              const pointsRecord = new PointsRecord({
                memberId: member._id,
                type: 'spend',
                points: pointsToDeduct,
                pointsBefore,
                pointsAfter: member.points,
                sourceType: 'refund',
                sourceId: refundRequest._id.toString(),
                description: '退菜扣除积分'
              });
              await pointsRecord.save();
            }
          }
        }
      }

      refundRequest.refundedAt = new Date();
      refundRequest.status = 'completed';
    } else {
      for (const refundItem of refundRequest.items) {
        const orderItem = order.items.id(refundItem.orderItemId);
        if (orderItem) {
          orderItem.itemStatus = 'pending';
          orderItem.refundRequestId = null;
        }
      }
      await order.save();
    }

    await refundRequest.save();

    req.io.emit('refundRequestReviewed', { type: 'refundRequestReviewed', refundRequest });
    req.io.emit('orderUpdated', order);

    res.json({
      message: status === 'approved' ? '审核通过，已退款' : '已拒绝退菜申请',
      refundRequest,
      order
    });
  } catch (error) {
    console.error('审核退菜申请失败:', error);
    res.status(500).json({ message: '审核失败', error: error.message });
  }
};

exports.getRefundRequestById = async (req, res) => {
  try {
    const { id } = req.params;

    const refundRequest = await RefundRequest.findById(id)
      .populate('orderId')
      .populate('memberId')
      .populate('operatorId');

    if (!refundRequest) {
      return res.status(404).json({ message: '退菜申请不存在' });
    }

    res.json(refundRequest);
  } catch (error) {
    console.error('获取退菜申请详情失败:', error);
    res.status(500).json({ message: '获取详情失败', error: error.message });
  }
};
