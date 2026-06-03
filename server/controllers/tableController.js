const Table = require('../models/Table');
const QRCode = require('qrcode');

exports.getTables = async (req, res) => {
  try {
    const { status } = req.query;
    const filter = {};
    
    if (status) {
      if (status === 'available') {
        filter.status = 'free';
      } else {
        filter.status = status;
      }
    }
    
    const tables = await Table.find(filter).sort({ tableNumber: 1 });
    res.json(tables);
  } catch (error) {
    res.status(500).json({ message: '获取桌台列表失败', error: error.message });
  }
};

exports.getTableById = async (req, res) => {
  try {
    const table = await Table.findById(req.params.id);
    if (!table) {
      return res.status(404).json({ message: '桌台不存在' });
    }
    res.json(table);
  } catch (error) {
    res.status(500).json({ message: '获取桌台信息失败', error: error.message });
  }
};

exports.createTable = async (req, res) => {
  try {
    const { tableNumber, name, seatCount } = req.body;
    
    const existingTable = await Table.findOne({ tableNumber });
    if (existingTable) {
      return res.status(400).json({ message: '桌台号已存在' });
    }

    const table = new Table({ tableNumber, name, seatCount });
    
    const qrCodeUrl = `weixin://scan?tableId=${table._id}`;
    table.qrCode = await QRCode.toDataURL(qrCodeUrl);
    table.qrCodeUrl = qrCodeUrl;
    
    await table.save();
    res.status(201).json(table);
  } catch (error) {
    res.status(500).json({ message: '创建桌台失败', error: error.message });
  }
};

exports.updateTable = async (req, res) => {
  try {
    const table = await Table.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true }
    );
    if (!table) {
      return res.status(404).json({ message: '桌台不存在' });
    }
    res.json(table);
  } catch (error) {
    res.status(500).json({ message: '更新桌台失败', error: error.message });
  }
};

exports.deleteTable = async (req, res) => {
  try {
    const table = await Table.findByIdAndDelete(req.params.id);
    if (!table) {
      return res.status(404).json({ message: '桌台不存在' });
    }
    res.json({ message: '删除成功' });
  } catch (error) {
    res.status(500).json({ message: '删除桌台失败', error: error.message });
  }
};

exports.resetTableStatus = async (req, res) => {
  try {
    const table = await Table.findById(req.params.id);
    if (!table) {
      return res.status(404).json({ message: '桌台不存在' });
    }
    table.status = 'free';
    await table.save();
    res.json(table);
  } catch (error) {
    res.status(500).json({ message: '重置桌台状态失败', error: error.message });
  }
};

exports.generateQRCode = async (req, res) => {
  try {
    const table = await Table.findById(req.params.id);
    if (!table) {
      return res.status(404).json({ message: '桌台不存在' });
    }
    
    const qrCodeUrl = `weixin://scan?tableId=${table._id}`;
    table.qrCode = await QRCode.toDataURL(qrCodeUrl);
    table.qrCodeUrl = qrCodeUrl;
    await table.save();
    
    res.json({ qrCode: table.qrCode });
  } catch (error) {
    res.status(500).json({ message: '生成二维码失败', error: error.message });
  }
};
