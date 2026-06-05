const Order = require('../models/Order');
const Table = require('../models/Table');
const Store = require('../models/Store');

const PAYMENT_TIMEOUT = 15;

exports.getOrders = async (req, res) => {
  try {
    const { status, tableId, orderNumber, page = 1, limit = 50 } = req.query;
    const filter = {};
    
    if (status) filter.status = status;
    if (tableId) filter.tableId = tableId;
    if (orderNumber) filter.orderNumber = { $regex: orderNumber, $options: 'i' };
    
    const orders = await Order.find(filter)
      .populate('tableId', 'tableNumber name')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));
    
    const total = await Order.countDocuments(filter);
    
    res.json({
      orders,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total
      }
    });
  } catch (error) {
    res.status(500).json({ message: '获取订单列表失败', error: error.message });
  }
};

exports.getTableOrders = async (req, res) => {
  try {
    const { tableId } = req.params;
    const { status } = req.query;
    const filter = { tableId };
    
    if (status) filter.status = status;
    
    const orders = await Order.find(filter)
      .sort({ createdAt: -1 });
    
    res.json(orders);
  } catch (error) {
    res.status(500).json({ message: '获取桌台订单失败', error: error.message });
  }
};

exports.getOrderById = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate('tableId', 'tableNumber name');
    if (!order) {
      return res.status(404).json({ message: '订单不存在' });
    }
    res.json(order);
  } catch (error) {
    res.status(500).json({ message: '获取订单信息失败', error: error.message });
  }
};

exports.createOrder = async (req, res) => {
  try {
    const { tableId, items, totalAmount, remark } = req.body;
    
    const table = await Table.findById(tableId);
    if (!table) {
      return res.status(404).json({ message: '桌台不存在' });
    }
    
    let paymentTimeout = PAYMENT_TIMEOUT;
    try {
      const store = await Store.findOne();
      if (store && store.orderConfig && store.orderConfig.paymentTimeout) {
        paymentTimeout = store.orderConfig.paymentTimeout;
      }
    } catch (e) {
      console.log('Using default payment timeout');
    }
    
    const orderNumber = 'ORD' + Date.now() + Math.random().toString(36).substr(2, 4).toUpperCase();
    
    const paymentExpireAt = new Date(Date.now() + paymentTimeout * 60 * 1000);
    
    const order = new Order({
      orderNumber,
      tableId,
      tableNumber: table.tableNumber,
      items,
      totalAmount,
      remark,
      status: 'pending_payment',
      paymentStatus: 'unpaid',
      paymentExpireAt
    });
    
    await order.save();
    
    table.status = 'occupied';
    await table.save();
    
    if (req.io) {
      req.io.emit('newOrder', order);
    }
    
    res.status(201).json(order);
  } catch (error) {
    res.status(500).json({ message: '创建订单失败', error: error.message });
  }
};

exports.payOrder = async (req, res) => {
  try {
    const { id } = req.params;
    const order = await Order.findById(id);
    
    if (!order) {
      return res.status(404).json({ message: '订单不存在' });
    }
    
    if (order.paymentStatus === 'paid') {
      return res.status(400).json({ message: '订单已支付' });
    }
    
    if (order.status === 'cancelled') {
      return res.status(400).json({ message: '订单已取消' });
    }
    
    order.paymentStatus = 'paid';
    order.status = 'pending';
    order.paidAt = new Date();
    await order.save();
    
    if (req.io) {
      req.io.emit('orderUpdated', order);
    }
    
    res.json({
      success: true,
      message: '支付成功',
      order
    });
  } catch (error) {
    res.status(500).json({ message: '支付失败', error: error.message });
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
    
    if (order.status === 'completed' || order.status === 'cancelled') {
      return res.status(400).json({ message: '订单无法取消' });
    }
    
    order.status = 'cancelled';
    order.cancelledAt = new Date();
    order.cancelledReason = reason || '用户取消';
    await order.save();
    
    const pendingOrders = await Order.find({
      tableId: order.tableId,
      status: { $nin: ['cancelled', 'completed'] }
    });
    
    if (pendingOrders.length === 0) {
      const table = await Table.findById(order.tableId);
      if (table) {
        table.status = 'free';
        await table.save();
      }
    }
    
    if (req.io) {
      req.io.emit('orderUpdated', order);
    }
    
    res.json({
      success: true,
      message: '订单已取消',
      order
    });
  } catch (error) {
    res.status(500).json({ message: '取消订单失败', error: error.message });
  }
};

exports.updateOrderStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const order = await Order.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    );
    if (!order) {
      return res.status(404).json({ message: '订单不存在' });
    }
    
    if (status === 'completed') {
      order.completedAt = new Date();
      await order.save();
    }
    
    if (req.io) {
      req.io.emit('orderUpdated', order);
    }
    
    res.json(order);
  } catch (error) {
    res.status(500).json({ message: '更新订单状态失败', error: error.message });
  }
};

exports.updatePaymentStatus = async (req, res) => {
  try {
    const { paymentStatus } = req.body;
    const order = await Order.findByIdAndUpdate(
      req.params.id,
      { paymentStatus },
      { new: true }
    );
    if (!order) {
      return res.status(404).json({ message: '订单不存在' });
    }
    
    if (req.io) {
      req.io.emit('orderUpdated', order);
    }
    
    res.json(order);
  } catch (error) {
    res.status(500).json({ message: '更新支付状态失败', error: error.message });
  }
};

exports.deleteOrder = async (req, res) => {
  try {
    const order = await Order.findByIdAndDelete(req.params.id);
    if (!order) {
      return res.status(404).json({ message: '订单不存在' });
    }
    res.json({ message: '删除成功' });
  } catch (error) {
    res.status(500).json({ message: '删除订单失败', error: error.message });
  }
};

exports.getStatistics = async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    const todayOrders = await Order.find({
      createdAt: { $gte: today, $lt: tomorrow }
    });
    
    const paidOrders = todayOrders.filter(o => o.paymentStatus === 'paid');
    const totalRevenue = paidOrders.reduce((sum, order) => sum + order.totalAmount, 0);
    const orderCount = todayOrders.length;
    const completedCount = todayOrders.filter(o => o.status === 'completed').length;
    
    const pendingPayment = todayOrders.filter(o => o.status === 'pending_payment').length;
    const newOrders = todayOrders.filter(o => o.status === 'pending').length;
    const preparing = todayOrders.filter(o => o.status === 'preparing').length;
    const ready = todayOrders.filter(o => o.status === 'ready').length;
    
    const dishStats = {};
    paidOrders.forEach(order => {
      order.items.forEach(item => {
        const key = item.dishId;
        if (!dishStats[key]) {
          dishStats[key] = {
            dishId: item.dishId,
            dishName: item.dishName,
            quantity: 0,
            totalAmount: 0
          };
        }
        dishStats[key].quantity += item.quantity;
        dishStats[key].totalAmount += item.subtotal;
      });
    });
    
    const topDishes = Object.values(dishStats)
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, 5);
    
    res.json({
      totalRevenue,
      orderCount,
      completedCount,
      pendingPayment,
      newOrders,
      preparing,
      ready,
      pendingCount: todayOrders.filter(o => ['pending_payment', 'pending', 'preparing', 'ready'].includes(o.status)).length,
      topDishes
    });
  } catch (error) {
    res.status(500).json({ message: '获取统计数据失败', error: error.message });
  }
};

exports.searchOrders = async (req, res) => {
  try {
    const { keyword, tableNumber, status, startDate, endDate } = req.query;
    const filter = {};
    
    if (keyword) {
      filter.orderNumber = { $regex: keyword, $options: 'i' };
    }
    
    if (tableNumber) {
      filter.tableNumber = tableNumber;
    }
    
    if (status) {
      filter.status = status;
    }
    
    if (startDate || endDate) {
      filter.createdAt = {};
      if (startDate) filter.createdAt.$gte = new Date(startDate);
      if (endDate) {
        const end = new Date(endDate);
        end.setDate(end.getDate() + 1);
        filter.createdAt.$lt = end;
      }
    }
    
    const orders = await Order.find(filter)
      .populate('tableId', 'tableNumber name')
      .sort({ createdAt: -1 })
      .limit(100);
    
    res.json(orders);
  } catch (error) {
    res.status(500).json({ message: '搜索订单失败', error: error.message });
  }
};

exports.addAddonOrder = async (req, res) => {
  try {
    const { id } = req.params;
    const { items, totalAmount } = req.body;
    
    const parentOrder = await Order.findById(id);
    if (!parentOrder) {
      return res.status(404).json({ message: '原订单不存在' });
    }
    
    if (parentOrder.status === 'cancelled') {
      return res.status(400).json({ message: '原订单已取消，无法加菜' });
    }
    
    const table = await Table.findById(parentOrder.tableId);
    if (!table) {
      return res.status(404).json({ message: '桌台不存在' });
    }
    
    const orderNumber = 'ADD' + Date.now() + Math.random().toString(36).substr(2, 4).toUpperCase();
    
    let paymentTimeout = PAYMENT_TIMEOUT;
    try {
      const store = await Store.findOne();
      if (store && store.orderConfig && store.orderConfig.paymentTimeout) {
        paymentTimeout = store.orderConfig.paymentTimeout;
      }
    } catch (e) {
      console.log('Using default payment timeout');
    }
    
    const paymentExpireAt = new Date(Date.now() + paymentTimeout * 60 * 1000);
    
    const addonItems = items.map(item => ({
      ...item,
      isAddon: true,
      itemStatus: 'pending'
    }));
    
    const addonOrder = new Order({
      orderNumber,
      parentOrderId: id,
      orderType: 'addon',
      tableId: parentOrder.tableId,
      tableNumber: parentOrder.tableNumber,
      memberId: parentOrder.memberId,
      items: addonItems,
      totalAmount,
      originalAmount: totalAmount,
      status: 'pending_payment',
      paymentStatus: 'unpaid',
      paymentExpireAt
    });
    
    await addonOrder.save();
    
    parentOrder.addonOrders.push(addonOrder._id);
    await parentOrder.save();
    
    if (req.io) {
      req.io.emit('newOrder', addonOrder);
      req.io.emit('orderUpdated', parentOrder);
    }
    
    res.status(201).json({
      success: true,
      message: '加菜成功',
      addonOrder,
      parentOrder
    });
  } catch (error) {
    res.status(500).json({ message: '加菜失败', error: error.message });
  }
};