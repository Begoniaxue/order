const Order = require('../models/Order');
const Table = require('../models/Table');

exports.getOrders = async (req, res) => {
  try {
    const { status, tableId } = req.query;
    const filter = {};
    
    if (status) filter.status = status;
    if (tableId) filter.tableId = tableId;
    
    const orders = await Order.find(filter)
      .populate('tableId', 'tableNumber name')
      .sort({ createdAt: -1 });
    
    res.json(orders);
  } catch (error) {
    res.status(500).json({ message: '获取订单列表失败', error: error.message });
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
    
    const orderNumber = 'ORD' + Date.now() + Math.random().toString(36).substr(2, 4).toUpperCase();
    
    const order = new Order({
      orderNumber,
      tableId,
      tableNumber: table.tableNumber,
      items,
      totalAmount,
      remark
    });
    
    await order.save();
    
    table.status = 'occupied';
    await table.save();
    
    res.status(201).json(order);
  } catch (error) {
    res.status(500).json({ message: '创建订单失败', error: error.message });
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
    
    const todayOrders = await Order.find({
      createdAt: { $gte: today }
    });
    
    const totalRevenue = todayOrders.reduce((sum, order) => sum + order.totalAmount, 0);
    const orderCount = todayOrders.length;
    const completedCount = todayOrders.filter(o => o.status === 'completed').length;
    
    res.json({
      totalRevenue,
      orderCount,
      completedCount,
      pendingCount: todayOrders.filter(o => o.status === 'pending').length
    });
  } catch (error) {
    res.status(500).json({ message: '获取统计数据失败', error: error.message });
  }
};
