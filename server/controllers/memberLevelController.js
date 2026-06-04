const MemberLevel = require('../models/MemberLevel');
const Member = require('../models/Member');

exports.getLevels = async (req, res) => {
  try {
    const { status } = req.query;
    const query = {};

    if (status) {
      query.status = status;
    }

    const levels = await MemberLevel.find(query).sort({ level: 1 });

    res.json(levels);
  } catch (error) {
    console.error('获取会员等级失败:', error);
    res.status(500).json({ message: '获取会员等级失败', error: error.message });
  }
};

exports.createLevel = async (req, res) => {
  try {
    const { name, level, minPoints, minConsumption, discount, pointsMultiplier, birthdayGift, benefits, bgColor, description } = req.body;

    if (!name || !level) {
      return res.status(400).json({ message: '请填写等级名称和等级' });
    }

    const existingLevel = await MemberLevel.findOne({ $or: [{ name }, { level }] });
    if (existingLevel) {
      return res.status(400).json({ message: '等级名称或等级已存在' });
    }

    const memberLevel = new MemberLevel({
      name,
      level,
      minPoints: minPoints || 0,
      minConsumption: minConsumption || 0,
      discount: discount || 100,
      pointsMultiplier: pointsMultiplier || 1,
      birthdayGift: birthdayGift || '',
      benefits: benefits || [],
      bgColor: bgColor || '#ff6b35',
      description: description || ''
    });

    await memberLevel.save();

    res.status(201).json(memberLevel);
  } catch (error) {
    console.error('创建会员等级失败:', error);
    res.status(500).json({ message: '创建失败', error: error.message });
  }
};

exports.updateLevel = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    const level = await MemberLevel.findByIdAndUpdate(
      id,
      updateData,
      { new: true }
    );

    if (!level) {
      return res.status(404).json({ message: '等级不存在' });
    }

    res.json(level);
  } catch (error) {
    console.error('更新会员等级失败:', error);
    res.status(500).json({ message: '更新失败', error: error.message });
  }
};

exports.deleteLevel = async (req, res) => {
  try {
    const { id } = req.params;

    const level = await MemberLevel.findById(id);
    if (!level) {
      return res.status(404).json({ message: '等级不存在' });
    }

    if (level.isDefault) {
      return res.status(400).json({ message: '默认等级不能删除' });
    }

    const memberCount = await Member.countDocuments({ levelId: id });
    if (memberCount > 0) {
      return res.status(400).json({ message: '该等级下还有会员，不能删除' });
    }

    await MemberLevel.findByIdAndDelete(id);

    res.json({ message: '删除成功' });
  } catch (error) {
    console.error('删除会员等级失败:', error);
    res.status(500).json({ message: '删除失败', error: error.message });
  }
};

exports.setDefaultLevel = async (req, res) => {
  try {
    const { id } = req.params;

    await MemberLevel.updateMany({}, { isDefault: false });

    const level = await MemberLevel.findByIdAndUpdate(
      id,
      { isDefault: true },
      { new: true }
    );

    if (!level) {
      return res.status(404).json({ message: '等级不存在' });
    }

    res.json({ message: '设置成功', level });
  } catch (error) {
    console.error('设置默认等级失败:', error);
    res.status(500).json({ message: '设置失败', error: error.message });
  }
};
