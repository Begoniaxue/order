const Category = require('../models/Category');

exports.getCategories = async (req, res) => {
  try {
    const { status } = req.query;
    const filter = status ? { status } : {};
    const categories = await Category.find(filter).sort({ sort: 1, createdAt: -1 });
    res.json(categories);
  } catch (error) {
    res.status(500).json({ message: '获取分类列表失败', error: error.message });
  }
};

exports.getCategoryById = async (req, res) => {
  try {
    const category = await Category.findById(req.params.id);
    if (!category) {
      return res.status(404).json({ message: '分类不存在' });
    }
    res.json(category);
  } catch (error) {
    res.status(500).json({ message: '获取分类信息失败', error: error.message });
  }
};

exports.createCategory = async (req, res) => {
  try {
    const category = new Category(req.body);
    await category.save();
    res.status(201).json(category);
  } catch (error) {
    res.status(500).json({ message: '创建分类失败', error: error.message });
  }
};

exports.updateCategory = async (req, res) => {
  try {
    const category = await Category.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true }
    );
    if (!category) {
      return res.status(404).json({ message: '分类不存在' });
    }
    res.json(category);
  } catch (error) {
    res.status(500).json({ message: '更新分类失败', error: error.message });
  }
};

exports.deleteCategory = async (req, res) => {
  try {
    const category = await Category.findByIdAndDelete(req.params.id);
    if (!category) {
      return res.status(404).json({ message: '分类不存在' });
    }
    res.json({ message: '删除成功' });
  } catch (error) {
    res.status(500).json({ message: '删除分类失败', error: error.message });
  }
};

exports.updateSort = async (req, res) => {
  try {
    const { categories } = req.body;
    for (const item of categories) {
      await Category.findByIdAndUpdate(item.id, { sort: item.sort });
    }
    res.json({ message: '排序更新成功' });
  } catch (error) {
    res.status(500).json({ message: '更新排序失败', error: error.message });
  }
};
