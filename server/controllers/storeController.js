const Store = require('../models/Store');

exports.getStore = async (req, res) => {
  try {
    let store = await Store.findOne();
    if (!store) {
      store = await Store.create({});
    }
    res.json(store);
  } catch (error) {
    res.status(500).json({ message: '获取门店信息失败', error: error.message });
  }
};

exports.updateStore = async (req, res) => {
  try {
    let store = await Store.findOne();
    if (!store) {
      store = new Store(req.body);
    } else {
      Object.assign(store, req.body);
    }
    await store.save();
    res.json(store);
  } catch (error) {
    res.status(500).json({ message: '更新门店信息失败', error: error.message });
  }
};
