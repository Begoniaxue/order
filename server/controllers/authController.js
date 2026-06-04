const jwt = require('jsonwebtoken');
const Admin = require('../models/Admin');

exports.login = async (req, res) => {
  try {
    const { username, password } = req.body;

    const admin = await Admin.findOne({ username });
    if (!admin) {
      return res.status(401).json({ message: '用户名或密码错误' });
    }

    const isMatch = await admin.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: '用户名或密码错误' });
    }

    const token = jwt.sign(
      { id: admin._id, username: admin.username, role: 'admin' },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      token,
      admin: {
        id: admin._id,
        username: admin.username
      }
    });
  } catch (error) {
    console.error('登录错误:', error);
    res.status(500).json({ message: '登录失败', error: error.message });
  }
};

exports.miniLogin = async (req, res) => {
  try {
    const { tableNumber, phone } = req.body;

    if (!tableNumber) {
      return res.status(400).json({ message: '请输入桌号' });
    }

    const token = jwt.sign(
      { tableNumber, phone: phone || '', role: 'customer' },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({
      token,
      user: {
        tableNumber,
        phone: phone || ''
      }
    });
  } catch (error) {
    console.error('小程序登录错误:', error);
    res.status(500).json({ message: '登录失败', error: error.message });
  }
};

exports.getProfile = async (req, res) => {
  try {
    res.json({
      _id: req.admin._id,
      username: req.admin.username
    });
  } catch (error) {
    res.status(500).json({ message: '获取用户信息失败' });
  }
};
