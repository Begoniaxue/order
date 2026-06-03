const Dish = require('../models/Dish');

exports.getDishes = async (req, res) => {
  try {
    const { categoryId, status, isRecommended, keyword } = req.query;
    const filter = {};
    
    if (categoryId) filter.categoryId = categoryId;
    if (status) filter.status = status;
    if (isRecommended) filter.isRecommended = isRecommended === 'true';
    if (keyword) {
      filter.$or = [
        { name: { $regex: keyword, $options: 'i' } },
        { description: { $regex: keyword, $options: 'i' } }
      ];
    }
    
    const dishes = await Dish.find(filter)
      .populate('categoryId', 'name')
      .sort({ sort: 1, createdAt: -1 });
    
    res.json(dishes);
  } catch (error) {
    res.status(500).json({ message: '获取菜品列表失败', error: error.message });
  }
};

exports.getDishById = async (req, res) => {
  try {
    const dish = await Dish.findById(req.params.id).populate('categoryId', 'name');
    if (!dish) {
      return res.status(404).json({ message: '菜品不存在' });
    }
    res.json(dish);
  } catch (error) {
    res.status(500).json({ message: '获取菜品信息失败', error: error.message });
  }
};

exports.createDish = async (req, res) => {
  try {
    const dish = new Dish(req.body);
    await dish.save();
    res.status(201).json(dish);
  } catch (error) {
    res.status(500).json({ message: '创建菜品失败', error: error.message });
  }
};

exports.updateDish = async (req, res) => {
  try {
    const dish = await Dish.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true }
    );
    if (!dish) {
      return res.status(404).json({ message: '菜品不存在' });
    }
    res.json(dish);
  } catch (error) {
    res.status(500).json({ message: '更新菜品失败', error: error.message });
  }
};

exports.deleteDish = async (req, res) => {
  try {
    const dish = await Dish.findByIdAndDelete(req.params.id);
    if (!dish) {
      return res.status(404).json({ message: '菜品不存在' });
    }
    res.json({ message: '删除成功' });
  } catch (error) {
    res.status(500).json({ message: '删除菜品失败', error: error.message });
  }
};

exports.updateStock = async (req, res) => {
  try {
    const { stock } = req.body;
    const dish = await Dish.findById(req.params.id);
    if (!dish) {
      return res.status(404).json({ message: '菜品不存在' });
    }
    dish.stock = stock;
    if (stock <= 0) {
      dish.status = 'sold_out';
    }
    await dish.save();
    res.json(dish);
  } catch (error) {
    res.status(500).json({ message: '更新库存失败', error: error.message });
  }
};

exports.batchUpdateStatus = async (req, res) => {
  try {
    const { ids, status } = req.body;
    await Dish.updateMany(
      { _id: { $in: ids } },
      { status }
    );
    res.json({ message: '批量更新成功' });
  } catch (error) {
    res.status(500).json({ message: '批量更新失败', error: error.message });
  }
};
