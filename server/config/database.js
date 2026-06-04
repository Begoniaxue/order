const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

let mongod = null;

const connect = async () => {
  let uri = process.env.MONGODB_URI;

  if (!uri || uri.includes('localhost') || uri.includes('127.0.0.1')) {
    try {
      mongod = await MongoMemoryServer.create();
      uri = mongod.getUri();
      console.log('Using in-memory MongoDB server');
    } catch (err) {
      console.error('Failed to start in-memory MongoDB:', err.message);
      console.log('Falling back to configured MONGODB_URI');
    }
  }

  try {
    await mongoose.connect(uri, {
      useNewUrlParser: true,
      useUnifiedTopology: true
    });
    console.log('MongoDB connected successfully');
    await seedData();
  } catch (err) {
    console.error('MongoDB connection error:', err);
    process.exit(1);
  }
};

const seedData = async () => {
  const Admin = require('../models/Admin');
  const Store = require('../models/Store');
  const Category = require('../models/Category');
  const Dish = require('../models/Dish');
  const Table = require('../models/Table');
  const MemberLevel = require('../models/MemberLevel');
  const StoredValueActivity = require('../models/StoredValueActivity');
  const CouponTemplate = require('../models/CouponTemplate');

  const mockDishes = [
    { name: '宫保鸡丁', price: 38, memberPrice: 36, description: '经典川菜，鸡肉鲜嫩，花生酥脆', ingredients: '鸡胸肉、花生、干辣椒、花椒', tags: ['热销', '辣'], status: 'on', isRecommended: true, stock: 50, sort: 1, specs: [{ name: '小份', price: 32, memberPrice: 30, stock: 30 }, { name: '大份', price: 45, memberPrice: 42, stock: 20 }] },
    { name: '麻婆豆腐', price: 28, memberPrice: 26, description: '麻辣鲜香，豆腐嫩滑', ingredients: '嫩豆腐、肉末、豆瓣酱', tags: ['经典', '辣'], status: 'on', isRecommended: true, stock: 100, sort: 2 },
    { name: '水煮鱼', price: 68, memberPrice: 65, description: '鱼肉鲜嫩，麻辣过瘾', ingredients: '草鱼、豆芽、干辣椒', tags: ['热销', '辣'], status: 'on', isRecommended: false, stock: 20, sort: 3, specs: [{ name: '草鱼', price: 68, memberPrice: 65, stock: 15 }, { name: '鲈鱼', price: 98, memberPrice: 93, stock: 10 }] },
    { name: '回锅肉', price: 48, memberPrice: 45, description: '肥而不腻，香辣可口', ingredients: '五花肉、青蒜、豆瓣酱', tags: ['经典'], status: 'on', isRecommended: false, stock: 30, sort: 4 },
    { name: '凉拌黄瓜', price: 18, memberPrice: 17, description: '清爽开胃，酸辣可口', ingredients: '黄瓜、蒜末、辣椒', tags: ['清爽'], status: 'on', isRecommended: false, stock: 80, sort: 1 },
    { name: '皮蛋豆腐', price: 22, memberPrice: 20, description: '口感细腻，营养丰富', ingredients: '皮蛋、嫩豆腐、葱花', tags: ['清爽'], status: 'on', isRecommended: false, stock: 60, sort: 2 },
    { name: '夫妻肺片', price: 42, memberPrice: 39, description: '麻辣鲜香，口感爽滑', ingredients: '牛肉、牛肚、牛杂', tags: ['经典', '辣'], status: 'on', isRecommended: true, stock: 25, sort: 3 },
    { name: '酸辣土豆丝', price: 22, memberPrice: 20, description: '酸辣开胃，脆爽可口', ingredients: '土豆、干辣椒、醋', tags: ['清爽'], status: 'on', isRecommended: false, stock: 90, sort: 4 },
    { name: '可乐', price: 8, memberPrice: 7, description: '冰爽可乐', tags: ['冷饮'], status: 'on', isRecommended: false, stock: 200, sort: 1 },
    { name: '柠檬水', price: 12, memberPrice: 11, description: '新鲜柠檬，清新解渴', tags: ['冷饮', '热饮'], status: 'on', isRecommended: false, stock: 150, sort: 2 },
    { name: '热奶茶', price: 18, memberPrice: 17, description: '香浓奶茶，温暖身心', tags: ['热饮'], status: 'on', isRecommended: true, stock: 100, sort: 3 },
    { name: '酸梅汤', price: 10, memberPrice: 9, description: '酸甜可口，消暑解渴', tags: ['冷饮'], status: 'on', isRecommended: false, stock: 120, sort: 4 },
    { name: '米饭', price: 3, memberPrice: 3, description: '香喷喷的白米饭', tags: ['必点'], status: 'on', isRecommended: false, stock: 500, sort: 1 },
    { name: '蛋炒饭', price: 18, memberPrice: 17, description: '粒粒分明，蛋香四溢', ingredients: '米饭、鸡蛋、葱花', tags: ['主食'], status: 'on', isRecommended: false, stock: 80, sort: 2 },
    { name: '扬州炒饭', price: 28, memberPrice: 26, description: '配料丰富，色香味俱全', ingredients: '米饭、虾仁、火腿、豌豆', tags: ['主食'], status: 'on', isRecommended: true, stock: 50, sort: 3 },
    { name: '牛肉面', price: 32, memberPrice: 30, description: '汤鲜味美，牛肉软烂', ingredients: '面条、牛肉、香菜', tags: ['主食'], status: 'on', isRecommended: false, stock: 40, sort: 4 }
  ];

  const mockTables = [
    { tableNumber: '1', name: '窗边一号', seatCount: 2, status: 'free' },
    { tableNumber: '2', name: '窗边二号', seatCount: 2, status: 'free' },
    { tableNumber: '3', name: '大厅三号', seatCount: 4, status: 'free' },
    { tableNumber: '4', name: '大厅四号', seatCount: 4, status: 'free' },
    { tableNumber: '5', name: '大厅五号', seatCount: 4, status: 'free' },
    { tableNumber: '6', name: '包厢六号', seatCount: 6, status: 'free' },
    { tableNumber: '7', name: '包厢七号', seatCount: 8, status: 'free' },
    { tableNumber: '8', name: '包厢八号', seatCount: 10, status: 'free' }
  ];

  try {
    const adminCount = await Admin.countDocuments();
    if (adminCount === 0) {
      const admin = new Admin({
        username: process.env.ADMIN_USERNAME || 'admin',
        password: process.env.ADMIN_PASSWORD || 'admin123'
      });
      await admin.save();
      console.log('默认管理员账号创建成功');
    }

    const storeCount = await Store.countDocuments();
    if (storeCount === 0) {
      await Store.create({
        name: '美味餐厅',
        description: '正宗川菜，美味可口',
        businessHours: '10:00 - 22:00',
        status: 'open',
        address: '北京市朝阳区xxx路xxx号',
        phone: '13800138000'
      });
      console.log('默认门店信息创建成功');
    }

    const defaultCategories = ['热菜', '凉菜', '饮品', '主食'];
    const categories = [];
    for (let i = 0; i < defaultCategories.length; i++) {
      let category = await Category.findOne({ name: defaultCategories[i] });
      if (!category) {
        category = await Category.create({ name: defaultCategories[i], sort: i });
        console.log(`分类 ${defaultCategories[i]} 创建成功`);
      }
      categories.push(category);
    }

    const dishCount = await Dish.countDocuments();
    if (dishCount === 0) {
      const categoryMap = {
        '热菜': categories[0]._id,
        '凉菜': categories[1]._id,
        '饮品': categories[2]._id,
        '主食': categories[3]._id
      };

      const dishCategoryMap = {
        '宫保鸡丁': '热菜', '麻婆豆腐': '热菜', '水煮鱼': '热菜', '回锅肉': '热菜',
        '凉拌黄瓜': '凉菜', '皮蛋豆腐': '凉菜', '夫妻肺片': '凉菜', '酸辣土豆丝': '凉菜',
        '可乐': '饮品', '柠檬水': '饮品', '热奶茶': '饮品', '酸梅汤': '饮品',
        '米饭': '主食', '蛋炒饭': '主食', '扬州炒饭': '主食', '牛肉面': '主食'
      };

      for (const dish of mockDishes) {
        const categoryName = dishCategoryMap[dish.name];
        await Dish.create({ ...dish, categoryId: categoryMap[categoryName] });
      }
      console.log(`${mockDishes.length} 道菜品创建成功`);
    }

    const tableCount = await Table.countDocuments();
    if (tableCount === 0) {
      for (const table of mockTables) {
        await Table.create(table);
      }
      console.log(`${mockTables.length} 个桌台创建成功`);
    }

    const memberLevelCount = await MemberLevel.countDocuments();
    if (memberLevelCount === 0) {
      const defaultLevels = [
        { name: '普通会员', level: 1, discount: 100, pointsMultiplier: 1, isDefault: true, bgColor: '#999999', description: '注册即成为普通会员' },
        { name: '银卡会员', level: 2, minPoints: 1000, minConsumption: 500, discount: 95, pointsMultiplier: 1.2, bgColor: '#c0c0c0', description: '累计消费500元升级' },
        { name: '金卡会员', level: 3, minPoints: 5000, minConsumption: 2000, discount: 90, pointsMultiplier: 1.5, bgColor: '#ffd700', description: '累计消费2000元升级' },
        { name: '钻石会员', level: 4, minPoints: 20000, minConsumption: 10000, discount: 85, pointsMultiplier: 2, bgColor: '#b9f2ff', description: '累计消费10000元升级' }
      ];
      for (const level of defaultLevels) {
        await MemberLevel.create(level);
      }
      console.log('4个会员等级创建成功');
    }

    const activityCount = await StoredValueActivity.countDocuments();
    if (activityCount === 0) {
      const now = new Date();
      const endTime = new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000);
      const defaultActivities = [
        { name: '充100送10', rechargeAmount: 100, giftAmount: 10, startTime: now, endTime, status: 'active', sort: 1 },
        { name: '充300送50', rechargeAmount: 300, giftAmount: 50, giftPoints: 300, startTime: now, endTime, status: 'active', sort: 2 },
        { name: '充500送100', rechargeAmount: 500, giftAmount: 100, giftPoints: 500, startTime: now, endTime, status: 'active', sort: 3 },
        { name: '充1000送250', rechargeAmount: 1000, giftAmount: 250, giftPoints: 1000, startTime: now, endTime, status: 'active', sort: 4 }
      ];
      for (const activity of defaultActivities) {
        await StoredValueActivity.create(activity);
      }
      console.log('4个储值活动创建成功');
    }

    const couponCount = await CouponTemplate.countDocuments();
    if (couponCount === 0) {
      const now = new Date();
      const endTime = new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000);
      const defaultCoupons = [
        { name: '新客5元券', type: 'amount', value: 5, minAmount: 30, validType: 'relative', validDays: 30, isPointsExchange: false, totalCount: 1000, status: 'active', description: '新用户专享' },
        { name: '满100减10元券', type: 'amount', value: 10, minAmount: 100, pointsRequired: 100, isPointsExchange: true, totalCount: 500, status: 'active', description: '积分兑换' },
        { name: '8.8折优惠券', type: 'discount', value: 88, minAmount: 50, pointsRequired: 200, isPointsExchange: true, totalCount: 300, status: 'active', description: '积分兑换' },
        { name: '满200减30元券', type: 'amount', value: 30, minAmount: 200, pointsRequired: 300, isPointsExchange: true, totalCount: 200, status: 'active', description: '积分兑换' }
      ];
      for (const coupon of defaultCoupons) {
        await CouponTemplate.create({ ...coupon, startTime: now, endTime });
      }
      console.log('4个优惠券模板创建成功');
    }

    const dishes = await Dish.find({});
    let updatedCount = 0;
    for (const dish of dishes) {
      let needsSave = false;
      if (dish.memberPrice === undefined || dish.memberPrice === null) {
        dish.memberPrice = Math.floor(dish.price * 0.95);
        needsSave = true;
      }
      if (dish.specs && dish.specs.length > 0) {
        dish.specs = dish.specs.map(spec => {
          if (spec.memberPrice === undefined || spec.memberPrice === null) {
            spec.memberPrice = Math.floor(spec.price * 0.95);
            needsSave = true;
          }
          return spec;
        });
      }
      if (needsSave) {
        await dish.save();
        updatedCount++;
      }
    }
    if (updatedCount > 0) {
      console.log(`已为 ${updatedCount} 道菜品设置会员价`);
    }
    console.log('菜品会员价检查完成');
  } catch (err) {
    console.error('数据初始化失败:', err.message);
  }
};

const disconnect = async () => {
  await mongoose.disconnect();
  if (mongod) {
    await mongod.stop();
  }
};

module.exports = { connect, disconnect };
