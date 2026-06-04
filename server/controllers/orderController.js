const Order = require('../models/Order');
const Table = require('../models/Table');
const Dish = require('../models/Dish');

const generateOrderNumber = () => {
  const date = new Date();
  const year = date.getFullYear().toString().slice(-2);
  const month = (date.getMonth() + 1).toString().padStart(2, '0');
  const day = date.getDate().toString().padStart(2, '0');
  const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
  return `${year}${month}${day}${random}`;
};

exports.getOrders = async (req, res) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    const query = {};
    
    if (status) {
      query.status = status;
    }

    const orders = await Order.find(query)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    const total = await Order.countDocuments(query);

    res.json({
      orders,
      total,
      page: parseInt(page),
      limit: parseInt(limit),
      totalPages: Math.ceil(total / limit)
    });
  } catch (error) {
    console.error('获取订单列表失败:', error);
    res.status(500).json({ message: '获取订单列表失败', error: error.message });
  }
};

exports.getStatistics = async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const [paidRevenue, orderCount, statusCount, topDishes] = await Promise.all([
      Order.aggregate([
        { $match: { createdAt: { $gte: today, $lt: tomorrow }, paymentStatus: 'paid' } },
        { $group: { _id: null, total: { $sum: '$payAmount' } } }
      ]),
      Order.countDocuments({ createdAt: { $gte: today, $lt: tomorrow } }),
      Order.aggregate([
        { $group: { _id: '$status', count: { $sum: 1 } } }
      ]),
      Order.aggregate([
        { $match: { createdAt: { $gte: today, $lt: tomorrow }, paymentStatus: 'paid' } },
        { $unwind: '$items' },
        { $group: { 
          _id: '$items.dishId', 
          dishName: { $first: '$items.dishName' },
          quantity: { $sum: '$items.quantity' },
          totalAmount: { $sum: '$items.subtotal' }
        }},
        { $sort: { quantity: -1 } },
        { $limit: 5 }
      ])
    ]);

    const statusMap = {};
    statusCount.forEach(item => {
      statusMap[item._id] = item.count;
    });

    const totalRevenue = paidRevenue[0]?.total || 0;
    const completedCount = statusMap.completed || 0;
    const pendingPayment = statusMap.pending_payment || 0;
    const newOrders = statusMap.pending || 0;
    const preparing = statusMap.preparing || statusMap.confirmed || 0;
    const ready = statusMap.ready || 0;
    const pendingCount = pendingPayment + newOrders + preparing + ready;

    res.json({
      totalRevenue,
      orderCount,
      completedCount,
      pendingCount,
      pendingPayment,
      newOrders,
      preparing,
      ready,
      topDishes: topDishes.map(d => ({
        dishId: d._id,
        dishName: d.dishName,
        quantity: d.quantity,
        totalAmount: d.totalAmount
      }))
    });
  } catch (error) {
    console.error('获取订单统计失败:', error);
    res.status(500).json({ message: '获取订单统计失败', error: error.message });
  }
};

exports.searchOrders = async (req, res) => {
  try {
    const { keyword, startDate, endDate, status } = req.query;
    const query = {};

    if (keyword) {
      query.$or = [
        { orderNumber: { $regex: keyword, $options: 'i' } },
        { tableNumber: { $regex: keyword, $options: 'i' } }
      ];
    }

    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) query.createdAt.$lte = new Date(endDate);
    }

    if (status) {
      query.status = status;
    }

    const orders = await Order.find(query).sort({ createdAt: -1 });
    res.json(orders);
  } catch (error) {
    console.error('搜索订单失败:', error);
    res.status(500).json({ message: '搜索订单失败', error: error.message });
  }
};

exports.getTableOrders = async (req, res) => {
  try {
    const { tableId } = req.params;
    const orders = await Order.find({ 
      tableId, 
      status: { $nin: ['cancelled', 'completed', 'refunded'] } 
    }).sort({ createdAt: -1 });
    res.json(orders);
  } catch (error) {
    console.error('获取桌台订单失败:', error);
    res.status(500).json({ message: '获取桌台订单失败', error: error.message });
  }
};

exports.getOrderById = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ message: '订单不存在' });
    }
    res.json(order);
  } catch (error) {
    console.error('获取订单详情失败:', error);
    res.status(500).json({ message: '获取订单详情失败', error: error.message });
  }
};

exports.createOrder = async (req, res) => {
  try {
    const { tableId, items, remark, memberId, useBalance, usePoints } = req.body;

    if (!tableId || !items || items.length === 0) {
      return res.status(400).json({ message: '请选择菜品' });
    }

    const table = await Table.findById(tableId);
    if (!table) {
      return res.status(404).json({ message: '桌台不存在' });
    }

    for (const item of items) {
      const dish = await Dish.findById(item.dishId);
      if (!dish || dish.status === 'sold_out' || dish.stock < item.quantity) {
        return res.status(400).json({ message: `菜品 ${dish?.name || '未知'} 库存不足` });
      }
    }

    const totalAmount = items.reduce((sum, item) => sum + item.subtotal, 0);
    const paymentExpireAt = new Date(Date.now() + 15 * 60 * 1000);

    const order = new Order({
      orderNumber: generateOrderNumber(),
      tableId,
      tableNumber: table.tableNumber,
      items,
      totalAmount,
      remark: remark || '',
      memberId: memberId || null,
      useBalance: useBalance || false,
      usePoints: usePoints || 0,
      paymentExpireAt
    });

    await order.save();

    for (const item of items) {
      await Dish.findByIdAndUpdate(item.dishId, { $inc: { stock: -item.quantity } });
    }

    table.status = 'occupied';
    await table.save();

    req.io.emit('newOrder', { type: 'newOrder', order });
    req.io.emit('orderUpdated', order);

    res.status(201).json({ message: '订单创建成功', order });
  } catch (error) {
    console.error('创建订单失败:', error);
    res.status(500).json({ message: '创建订单失败', error: error.message });
  }
};

exports.addAddonOrder = async (req, res) => {
  try {
    const { id } = req.params;
    const { items, remark, memberId } = req.body;

    const parentOrder = await Order.findById(id);
    if (!parentOrder) {
      return res.status(404).json({ message: '主订单不存在' });
    }

    if (['cancelled', 'completed', 'refunded'].includes(parentOrder.status)) {
      return res.status(400).json({ message: '该订单已结束，不能加菜' });
    }

    if (!items || items.length === 0) {
      return res.status(400).json({ message: '请选择菜品' });
    }

    for (const item of items) {
      const dish = await Dish.findById(item.dishId);
      if (!dish || dish.status === 'sold_out' || dish.stock < item.quantity) {
        return res.status(400).json({ message: `菜品 ${dish?.name || '未知'} 库存不足` });
      }
    }

    const totalAmount = items.reduce((sum, item) => sum + item.subtotal, 0);
    const paymentExpireAt = new Date(Date.now() + 15 * 60 * 1000);

    const addonOrder = new Order({
      orderNumber: generateOrderNumber(),
      parentOrderId: parentOrder._id,
      orderType: 'addon',
      tableId: parentOrder.tableId,
      tableNumber: parentOrder.tableNumber,
      memberId: memberId || parentOrder.memberId || null,
      items: items.map(item => ({
        ...item,
        remark: item.remark || '',
        addedBy: memberId || ''
      })),
      totalAmount,
      originalAmount: totalAmount,
      remark: remark || '',
      paymentExpireAt
    });

    await addonOrder.save();

    if (!parentOrder.addonOrders) {
      parentOrder.addonOrders = [];
    }
    parentOrder.addonOrders.push(addonOrder._id);
    await parentOrder.save();

    for (const item of items) {
      await Dish.findByIdAndUpdate(item.dishId, { $inc: { stock: -item.quantity } });
    }

    const table = await Table.findById(parentOrder.tableId);
    if (table && table.status === 'free') {
      table.status = 'occupied';
      await table.save();
    }

    req.io.emit('newOrder', { type: 'newOrder', order: addonOrder });
    req.io.emit('orderUpdated', addonOrder);
    req.io.emit('orderUpdated', parentOrder);

    res.status(201).json({
      message: '加菜成功',
      order: addonOrder,
      parentOrder
    });
  } catch (error) {
    console.error('加菜失败:', error);
    res.status(500).json({ message: '加菜失败', error: error.message });
  }
};

exports.payOrder = async (req, res) => {
  try {
    const { id } = req.params;
    const { paymentMethod, couponId, useBalance, pointsToUse, memberId } = req.body;

    const order = await Order.findById(id);
    if (!order) {
      return res.status(404).json({ message: '订单不存在' });
    }

    if (order.status !== 'pending_payment') {
      return res.status(400).json({ message: '订单状态不正确' });
    }

    if (order.paymentExpireAt < new Date()) {
      order.status = 'cancelled';
      order.cancelledAt = new Date();
      order.cancelledReason = '支付超时';
      await order.save();
      return res.status(400).json({ message: '订单已过期，请重新下单' });
    }

    let member = null;
    if (memberId) {
      member = await require('../models/Member').findById(memberId);
    }

    let totalAmount = order.totalAmount;
    let couponDiscount = 0;
    let pointsDiscount = 0;
    let balanceAmount = 0;
    let memberDiscount = 0;

    if (member) {
      const level = await require('../models/MemberLevel').findById(member.levelId);
      if (level && level.discount < 100) {
        memberDiscount = totalAmount * (100 - level.discount) / 100;
        totalAmount -= memberDiscount;
        order.memberDiscount = memberDiscount;
      }
    }

    if (couponId && member) {
      const Coupon = require('../models/Coupon');
      const coupon = await Coupon.findOne({
        _id: couponId,
        memberId: member._id,
        status: 'unused'
      });

      if (coupon) {
        const now = new Date();
        if (coupon.startTime <= now && coupon.endTime >= now && order.totalAmount >= coupon.minAmount) {
          if (coupon.type === 'amount') {
            couponDiscount = coupon.value;
          } else if (coupon.type === 'discount') {
            couponDiscount = totalAmount * (100 - coupon.value) / 100;
          }
          totalAmount = Math.max(0, totalAmount - couponDiscount);
          order.couponId = couponId;
          order.couponDiscount = couponDiscount;
        }
      }
    }

    if (pointsToUse && member && member.points >= pointsToUse) {
      pointsDiscount = pointsToUse * 0.01;
      totalAmount = Math.max(0, totalAmount - pointsDiscount);
      order.pointsDeducted = pointsToUse;
      order.pointsDiscount = pointsDiscount;
    }

    if (useBalance && member) {
      balanceAmount = Math.min(member.balance, totalAmount);
      totalAmount -= balanceAmount;
      order.useBalance = true;
      order.balanceAmount = balanceAmount;
    }

    order.originalAmount = order.totalAmount;
    order.discountAmount = memberDiscount + couponDiscount + pointsDiscount;
    order.payAmount = totalAmount;

    if (totalAmount > 0) {
      order.paymentMethod = paymentMethod || 'wechat';
    } else {
      order.paymentMethod = 'balance';
    }

    if (balanceAmount > 0 && member) {
      member.balance -= balanceAmount;
      await member.save();

      const StoredValueRecord = require('../models/StoredValueRecord');
      await StoredValueRecord.create({
        memberId: member._id,
        orderNo: `BAL${Date.now()}`,
        rechargeAmount: 0,
        giftAmount: 0,
        giftPoints: 0,
        balanceBefore: member.balance + balanceAmount,
        balanceAfter: member.balance,
        paymentMethod: 'balance',
        paymentStatus: 'paid',
        paidAt: new Date(),
        remark: '订单余额支付'
      });
    }

    if (pointsToUse && member) {
      member.points -= pointsToUse;
      await member.save();

      const PointsRecord = require('../models/PointsRecord');
      await PointsRecord.create({
        memberId: member._id,
        type: 'spend',
        points: pointsToUse,
        pointsBefore: member.points + pointsToUse,
        pointsAfter: member.points,
        sourceType: 'order',
        sourceId: order._id.toString(),
        description: '订单积分抵扣'
      });
    }

    if (couponId && member) {
      const Coupon = require('../models/Coupon');
      await Coupon.findByIdAndUpdate(couponId, {
        status: 'used',
        usedOrderId: order._id,
        usedAt: new Date()
      });
    }

    if (member && order.orderType !== 'addon') {
      let earnedPoints = Math.floor(order.payAmount);
      const level = await require('../models/MemberLevel').findById(member.levelId);
      if (level && level.pointsMultiplier) {
        earnedPoints = Math.floor(earnedPoints * level.pointsMultiplier);
      }

      member.points += earnedPoints;
      member.totalPoints += earnedPoints;
      member.totalConsumption += order.payAmount;
      member.orderCount += 1;
      member.lastConsumptionTime = new Date();
      await member.save();

      order.earnedPoints = earnedPoints;

      const PointsRecord = require('../models/PointsRecord');
      await PointsRecord.create({
        memberId: member._id,
        type: 'earn',
        points: earnedPoints,
        pointsBefore: member.points - earnedPoints,
        pointsAfter: member.points,
        sourceType: 'order',
        sourceId: order._id.toString(),
        description: '消费赠送积分'
      });
    }

    order.status = 'pending';
    order.paymentStatus = 'paid';
    order.paidAt = new Date();
    order.memberId = member?._id || order.memberId;

    await order.save();

    req.io.emit('orderUpdated', order);

    res.json({
      message: '支付成功',
      order,
      memberInfo: member ? {
        balance: member.balance,
        points: member.points
      } : null
    });
  } catch (error) {
    console.error('支付订单失败:', error);
    res.status(500).json({ message: '支付订单失败', error: error.message });
  }
};

exports.cancelOrder = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;

    const order = await Order.findById(id);
    if (!order) {
      return res.status(404).json({ message: '订单不存在' });
    }

    if (['completed', 'cancelled', 'refunded'].includes(order.status)) {
      return res.status(400).json({ message: '该订单无法取消' });
    }

    for (const item of order.items) {
      await Dish.findByIdAndUpdate(item.dishId, { $inc: { stock: item.quantity } });
    }

    order.status = 'cancelled';
    order.cancelledAt = new Date();
    order.cancelledReason = reason || '用户取消';
    await order.save();

    const pendingOrders = await Order.find({
      tableId: order.tableId,
      status: { $nin: ['cancelled', 'completed', 'refunded'] }
    });

    if (pendingOrders.length === 0) {
      const table = await Table.findById(order.tableId);
      if (table) {
        table.status = 'free';
        await table.save();
      }
    }

    req.io.emit('orderUpdated', order);

    res.json({ message: '订单已取消', order });
  } catch (error) {
    console.error('取消订单失败:', error);
    res.status(500).json({ message: '取消订单失败', error: error.message });
  }
};

exports.updateOrderStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const order = await Order.findById(id);
    if (!order) {
      return res.status(404).json({ message: '订单不存在' });
    }

    const validStatuses = ['pending_payment', 'pending', 'confirmed', 'preparing', 'ready', 'served', 'completed', 'cancelled', 'refunded'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ message: '无效的订单状态' });
    }

    order.status = status;

    if (status === 'completed') {
      order.completedAt = new Date();

      const pendingOrders = await Order.find({
        tableId: order.tableId,
        status: { $nin: ['cancelled', 'completed', 'refunded'] }
      });

      if (pendingOrders.length === 0) {
        const table = await Table.findById(order.tableId);
        if (table) {
          table.status = 'free';
          await table.save();
        }
      }
    }

    await order.save();
    req.io.emit('orderUpdated', order);

    res.json({ message: '状态已更新', order });
  } catch (error) {
    console.error('更新订单状态失败:', error);
    res.status(500).json({ message: '更新订单状态失败', error: error.message });
  }
};

exports.updatePaymentStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { paymentStatus } = req.body;

    const order = await Order.findById(id);
    if (!order) {
      return res.status(404).json({ message: '订单不存在' });
    }

    order.paymentStatus = paymentStatus;
    if (paymentStatus === 'paid') {
      order.paidAt = new Date();
    }

    await order.save();
    res.json({ message: '支付状态已更新', order });
  } catch (error) {
    console.error('更新支付状态失败:', error);
    res.status(500).json({ message: '更新支付状态失败', error: error.message });
  }
};

exports.deleteOrder = async (req, res) => {
  try {
    const order = await Order.findByIdAndDelete(req.params.id);
    if (!order) {
      return res.status(404).json({ message: '订单不存在' });
    }
    res.json({ message: '订单已删除' });
  } catch (error) {
    console.error('删除订单失败:', error);
    res.status(500).json({ message: '删除订单失败', error: error.message });
  }
};
