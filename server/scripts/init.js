require('dotenv').config();
const Admin = require('../models/Admin');
const Store = require('../models/Store');
const Category = require('../models/Category');
const Dish = require('../models/Dish');
const Table = require('../models/Table');
const { connect, disconnect } = require('../config/database');

const initData = async () => {
  try {
    await connect();

    console.log('开始初始化数据...');

    const existingAdmin = await Admin.findOne({ username: process.env.ADMIN_USERNAME });
    if (!existingAdmin) {
      const admin = new Admin({
        username: process.env.ADMIN_USERNAME,
        password: process.env.ADMIN_PASSWORD
      });
      await admin.save();
      console.log('默认管理员账号创建成功');
    } else {
      console.log('管理员账号已存在');
    }

    const existingStore = await Store.findOne();
    if (!existingStore) {
      await Store.create({});
      console.log('默认门店信息创建成功');
    } else {
      console.log('门店信息已存在');
    }

    const categories = ['热菜', '凉菜', '饮品', '主食'];
    for (let i = 0; i < categories.length; i++) {
      const existingCategory = await Category.findOne({ name: categories[i] });
      if (!existingCategory) {
        await Category.create({ name: categories[i], sort: i });
        console.log(`分类 ${categories[i]} 创建成功`);
      }
    }

    console.log('数据初始化完成!');
    await disconnect();
    process.exit(0);
  } catch (error) {
    console.error('初始化失败:', error);
    await disconnect();
    process.exit(1);
  }
};

initData();
