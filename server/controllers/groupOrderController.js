const GroupOrder = require('../models/GroupOrder');
const Table = require('../models/Table');
const Order = require('../models/Order');

const generateGroupNo = () => {
  return 'G' + Date.now().toString().slice(-8) + Math.floor(Math.random() * 1000).toString().padStart(3, '0');
};

const generateOrderNumber = () => {
  const date = new Date();
  const year = date.getFullYear().toString().slice(-2);
  const month = (date.getMonth() + 1).toString().padStart(2, '0');
  const day = date.getDate().toString().padStart(2, '0');
  const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
  return `${year}${month}${day}${random}`;
};

exports.createGroupOrder = async (req, res) => {
  try {
    const { tableId, creatorId, creatorPhone, nickname, avatar } = req.body;

    if (!tableId || !creatorId) {
      return res.status(400).json({ message: '缺少必要参数' });
    }

    const table = await Table.findById(tableId);
    if (!table) {
      return res.status(404).json({ message: '桌台不存在' });
    }

    const existingGroup = await GroupOrder.findOne({
      tableId,
      status: { $in: ['ordering', 'settling'] }
    });

    if (existingGroup) {
      return res.status(400).json({
        message: '该桌台已有拼单进行中',
        groupOrder: existingGroup
      });
    }

    const expireAt = new Date(Date.now() + 2 * 60 * 60 * 1000);

    const groupOrder = new GroupOrder({
      groupNo: generateGroupNo(),
      tableId,
      tableNumber: table.tableNumber,
      creatorId,
      creatorPhone: creatorPhone || '',
      members: [{
        id: creatorId,
        nickname: nickname || '用户' + creatorId.slice(-4),
        avatar: avatar || ''
      }],
      items: [],
      totalAmount: 0,
      status: 'ordering',
      expireAt
    });

    await groupOrder.save();

    table.status = 'occupied';
    await table.save();

    res.status(201).json(groupOrder);
  } catch (error) {
    console.error('创建拼单失败:', error);
    res.status(500).json({ message: '创建拼单失败', error: error.message });
  }
};

exports.joinGroupOrder = async (req, res) => {
  try {
    const { groupNo, memberId, nickname, avatar } = req.body;

    if (!groupNo || !memberId) {
      return res.status(400).json({ message: '缺少必要参数' });
    }

    const groupOrder = await GroupOrder.findOne({ groupNo });
    if (!groupOrder) {
      return res.status(404).json({ message: '拼单不存在' });
    }

    if (groupOrder.status !== 'ordering') {
      return res.status(400).json({ message: '拼单已结束' });
    }

    const existingMember = groupOrder.members.find(m => m.id === memberId);
    if (existingMember) {
      return res.json({
        message: '已加入拼单',
        groupOrder
      });
    }

    groupOrder.members.push({
      id: memberId,
      nickname: nickname || '用户' + memberId.slice(-4),
      avatar: avatar || ''
    });

    await groupOrder.save();

    req.io.emit(`groupOrder:${groupNo}:updated`, groupOrder);

    res.json({
      message: '加入成功',
      groupOrder
    });
  } catch (error) {
    console.error('加入拼单失败:', error);
    res.status(500).json({ message: '加入拼单失败', error: error.message });
  }
};

exports.getGroupOrder = async (req, res) => {
  try {
    const { groupNo } = req.params;

    const groupOrder = await GroupOrder.findOne({ groupNo });
    if (!groupOrder) {
      return res.status(404).json({ message: '拼单不存在' });
    }

    res.json(groupOrder);
  } catch (error) {
    console.error('获取拼单失败:', error);
    res.status(500).json({ message: '获取拼单失败', error: error.message });
  }
};

exports.getGroupOrderByTable = async (req, res) => {
  try {
    const { tableId } = req.params;

    const groupOrder = await GroupOrder.findOne({
      tableId,
      status: { $in: ['ordering', 'settling'] }
    });

    res.json(groupOrder || null);
  } catch (error) {
    console.error('获取拼单失败:', error);
    res.status(500).json({ message: '获取拼单失败', error: error.message });
  }
};

exports.addItem = async (req, res) => {
  try {
    const { groupNo } = req.params;
    const { dishId, dishName, dishImage, specName, price, quantity, remark, addedBy } = req.body;

    if (!groupNo || !dishId || !addedBy) {
      return res.status(400).json({ message: '缺少必要参数' });
    }

    const groupOrder = await GroupOrder.findOne({ groupNo });
    if (!groupOrder) {
      return res.status(404).json({ message: '拼单不存在' });
    }

    if (groupOrder.status !== 'ordering') {
      return res.status(400).json({ message: '拼单已结束' });
    }

    const existingIndex = groupOrder.items.findIndex(
      item => item.dishId.toString() === dishId && item.specName === (specName || '') && item.addedBy === addedBy && item.remark === (remark || '')
    );

    const subtotal = price * quantity;

    if (existingIndex > -1) {
      groupOrder.items[existingIndex].quantity += quantity;
      groupOrder.items[existingIndex].subtotal += subtotal;
    } else {
      groupOrder.items.push({
        dishId,
        dishName,
        dishImage: dishImage || '',
        specName: specName || '',
        price,
        quantity,
        subtotal,
        remark: remark || '',
        addedBy
      });
    }

    groupOrder.totalAmount = groupOrder.items.reduce((sum, item) => sum + item.subtotal, 0);

    await groupOrder.save();

    req.io.emit(`groupOrder:${groupNo}:updated`, groupOrder);

    res.json(groupOrder);
  } catch (error) {
    console.error('添加菜品失败:', error);
    res.status(500).json({ message: '添加菜品失败', error: error.message });
  }
};

exports.updateItem = async (req, res) => {
  try {
    const { groupNo, itemId } = req.params;
    const { quantity } = req.body;

    const groupOrder = await GroupOrder.findOne({ groupNo });
    if (!groupOrder) {
      return res.status(404).json({ message: '拼单不存在' });
    }

    if (groupOrder.status !== 'ordering') {
      return res.status(400).json({ message: '拼单已结束' });
    }

    const item = groupOrder.items.id(itemId);
    if (!item) {
      return res.status(404).json({ message: '菜品不存在' });
    }

    if (quantity <= 0) {
      groupOrder.items.pull(itemId);
    } else {
      item.quantity = quantity;
      item.subtotal = item.price * quantity;
    }

    groupOrder.totalAmount = groupOrder.items.reduce((sum, item) => sum + item.subtotal, 0);

    await groupOrder.save();

    req.io.emit(`groupOrder:${groupNo}:updated`, groupOrder);

    res.json(groupOrder);
  } catch (error) {
    console.error('更新菜品失败:', error);
    res.status(500).json({ message: '更新菜品失败', error: error.message });
  }
};

exports.removeItem = async (req, res) => {
  try {
    const { groupNo, itemId } = req.params;

    const groupOrder = await GroupOrder.findOne({ groupNo });
    if (!groupOrder) {
      return res.status(404).json({ message: '拼单不存在' });
    }

    if (groupOrder.status !== 'ordering') {
      return res.status(400).json({ message: '拼单已结束' });
    }

    groupOrder.items.pull(itemId);
    groupOrder.totalAmount = groupOrder.items.reduce((sum, item) => sum + item.subtotal, 0);

    await groupOrder.save();

    req.io.emit(`groupOrder:${groupNo}:updated`, groupOrder);

    res.json(groupOrder);
  } catch (error) {
    console.error('删除菜品失败:', error);
    res.status(500).json({ message: '删除菜品失败', error: error.message });
  }
};

exports.leaveGroupOrder = async (req, res) => {
  try {
    const { groupNo } = req.params;
    const { memberId } = req.body;

    const groupOrder = await GroupOrder.findOne({ groupNo });
    if (!groupOrder) {
      return res.status(404).json({ message: '拼单不存在' });
    }

    if (groupOrder.creatorId === memberId) {
      return res.status(400).json({ message: '创建者不能退出拼单' });
    }

    groupOrder.members = groupOrder.members.filter(m => m.id !== memberId);
    groupOrder.items = groupOrder.items.filter(item => item.addedBy !== memberId);
    groupOrder.totalAmount = groupOrder.items.reduce((sum, item) => sum + item.subtotal, 0);

    await groupOrder.save();

    req.io.emit(`groupOrder:${groupNo}:updated`, groupOrder);

    res.json({ message: '已退出拼单' });
  } catch (error) {
    console.error('退出拼单失败:', error);
    res.status(500).json({ message: '退出拼单失败', error: error.message });
  }
};

exports.settleGroupOrder = async (req, res) => {
  try {
    const { groupNo } = req.params;
    const { settleType, memberId, couponId, useBalance, usePoints } = req.body;

    const groupOrder = await GroupOrder.findOne({ groupNo });
    if (!groupOrder) {
      return res.status(404).json({ message: '拼单不存在' });
    }

    if (groupOrder.status !== 'ordering') {
      return res.status(400).json({ message: '拼单状态错误' });
    }

    if (groupOrder.items.length === 0) {
      return res.status(400).json({ message: '还没有添加菜品' });
    }

    if (settleType === 'aa') {
      groupOrder.settleType = 'aa';
      const memberCount = groupOrder.members.length;
      const perPersonAmount = Math.ceil(groupOrder.totalAmount / memberCount * 100) / 100;

      groupOrder.members.forEach(member => {
        member.settleAmount = perPersonAmount;
      });

      groupOrder.status = 'settling';
      await groupOrder.save();

      req.io.emit(`groupOrder:${groupNo}:updated`, groupOrder);

      res.json({
        message: '已进入结算阶段',
        groupOrder
      });
    } else {
      const orderItems = groupOrder.items.map(item => ({
        dishId: item.dishId,
        dishName: item.dishName,
        dishImage: item.dishImage,
        specName: item.specName,
        price: item.price,
        quantity: item.quantity,
        subtotal: item.subtotal,
        remark: item.remark,
        addedBy: item.addedBy
      }));

      const paymentExpireAt = new Date(Date.now() + 15 * 60 * 1000);

      const order = new Order({
        orderNumber: generateOrderNumber(),
        tableId: groupOrder.tableId,
        tableNumber: groupOrder.tableNumber,
        groupOrderId: groupOrder._id,
        items: orderItems,
        totalAmount: groupOrder.totalAmount,
        originalAmount: groupOrder.totalAmount,
        couponId: couponId || null,
        useBalance: useBalance || false,
        pointsDeducted: usePoints || 0,
        paymentExpireAt
      });

      await order.save();

      groupOrder.orderId = order._id;
      groupOrder.status = 'completed';
      groupOrder.closedAt = new Date();
      await groupOrder.save();

      for (const item of groupOrder.items) {
        const Dish = require('../models/Dish');
        await Dish.findByIdAndUpdate(item.dishId, { $inc: { stock: -item.quantity } });
      }

      req.io.emit('newOrder', { type: 'newOrder', order });
      req.io.emit('orderUpdated', order);
      req.io.emit(`groupOrder:${groupNo}:updated`, groupOrder);

      res.json({
        message: '订单已创建',
        order,
        groupOrder
      });
    }
  } catch (error) {
    console.error('结算拼单失败:', error);
    res.status(500).json({ message: '结算失败', error: error.message });
  }
};

exports.memberPay = async (req, res) => {
  try {
    const { groupNo } = req.params;
    const { memberId, paymentMethod } = req.body;

    const groupOrder = await GroupOrder.findOne({ groupNo });
    if (!groupOrder) {
      return res.status(404).json({ message: '拼单不存在' });
    }

    if (groupOrder.status !== 'settling') {
      return res.status(400).json({ message: '拼单不在结算阶段' });
    }

    const member = groupOrder.members.find(m => m.id === memberId);
    if (!member) {
      return res.status(404).json({ message: '您不在此拼单中' });
    }

    if (member.isSettled) {
      return res.status(400).json({ message: '您已支付' });
    }

    member.isSettled = true;
    await groupOrder.save();

    const allSettled = groupOrder.members.every(m => m.isSettled);
    if (allSettled) {
      const orderItems = groupOrder.items.map(item => ({
        dishId: item.dishId,
        dishName: item.dishName,
        dishImage: item.dishImage,
        specName: item.specName,
        price: item.price,
        quantity: item.quantity,
        subtotal: item.subtotal,
        remark: item.remark,
        addedBy: item.addedBy
      }));

      const paymentExpireAt = new Date(Date.now() + 15 * 60 * 1000);

      const order = new Order({
        orderNumber: generateOrderNumber(),
        tableId: groupOrder.tableId,
        tableNumber: groupOrder.tableNumber,
        groupOrderId: groupOrder._id,
        items: orderItems,
        totalAmount: groupOrder.totalAmount,
        originalAmount: groupOrder.totalAmount,
        status: 'pending',
        paymentStatus: 'paid',
        paymentMethod: paymentMethod || 'wechat',
        paidAt: new Date(),
        paymentExpireAt
      });

      await order.save();

      groupOrder.orderId = order._id;
      groupOrder.status = 'completed';
      groupOrder.closedAt = new Date();
      await groupOrder.save();

      for (const item of groupOrder.items) {
        const Dish = require('../models/Dish');
        await Dish.findByIdAndUpdate(item.dishId, { $inc: { stock: -item.quantity } });
      }

      req.io.emit('newOrder', { type: 'newOrder', order });
      req.io.emit('orderUpdated', order);
    }

    req.io.emit(`groupOrder:${groupNo}:updated`, groupOrder);

    res.json({
      message: '支付成功',
      groupOrder,
      allSettled
    });
  } catch (error) {
    console.error('支付失败:', error);
    res.status(500).json({ message: '支付失败', error: error.message });
  }
};

exports.cancelGroupOrder = async (req, res) => {
  try {
    const { groupNo } = req.params;

    const groupOrder = await GroupOrder.findOne({ groupNo });
    if (!groupOrder) {
      return res.status(404).json({ message: '拼单不存在' });
    }

    groupOrder.status = 'cancelled';
    groupOrder.closedAt = new Date();
    await groupOrder.save();

    const pendingGroups = await GroupOrder.find({
      tableId: groupOrder.tableId,
      status: { $in: ['ordering', 'settling'] }
    });

    if (pendingGroups.length === 0) {
      const pendingOrders = await Order.find({
        tableId: groupOrder.tableId,
        status: { $nin: ['cancelled', 'completed', 'refunded'] }
      });

      if (pendingOrders.length === 0) {
        const table = await Table.findById(groupOrder.tableId);
        if (table) {
          table.status = 'free';
          await table.save();
        }
      }
    }

    req.io.emit(`groupOrder:${groupNo}:updated`, groupOrder);

    res.json({ message: '拼单已取消' });
  } catch (error) {
    console.error('取消拼单失败:', error);
    res.status(500).json({ message: '取消拼单失败', error: error.message });
  }
};
