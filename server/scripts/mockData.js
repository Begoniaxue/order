require('dotenv').config();
const Admin = require('../models/Admin');
const Store = require('../models/Store');
const Category = require('../models/Category');
const Dish = require('../models/Dish');
const Table = require('../models/Table');
const Order = require('../models/Order');
const { connect, disconnect } = require('../config/database');

const mockDishes = [
  {
    name: '宫保鸡丁',
    price: 38,
    description: '经典川菜，鸡肉鲜嫩，花生酥脆',
    ingredients: '鸡胸肉、花生、干辣椒、花椒',
    tags: ['热销', '辣'],
    status: 'on',
    isRecommended: true,
    stock: 50,
    sort: 1,
    specs: [
      { name: '小份', price: 32, stock: 30 },
      { name: '大份', price: 45, stock: 20 }
    ]
  },
  {
    name: '麻婆豆腐',
    price: 28,
    description: '麻辣鲜香，豆腐嫩滑',
    ingredients: '嫩豆腐、肉末、豆瓣酱',
    tags: ['经典', '辣'],
    status: 'on',
    isRecommended: true,
    stock: 100,
    sort: 2
  },
  {
    name: '水煮鱼',
    price: 68,
    description: '鱼肉鲜嫩，麻辣过瘾',
    ingredients: '草鱼、豆芽、干辣椒',
    tags: ['热销', '辣'],
    status: 'on',
    isRecommended: false,
    stock: 20,
    sort: 3,
    specs: [
      { name: '草鱼', price: 68, stock: 15 },
      { name: '鲈鱼', price: 98, stock: 10 }
    ]
  },
  {
    name: '回锅肉',
    price: 48,
    description: '肥而不腻，香辣可口',
    ingredients: '五花肉、青蒜、豆瓣酱',
    tags: ['经典'],
    status: 'on',
    isRecommended: false,
    stock: 30,
    sort: 4
  },
  {
    name: '凉拌黄瓜',
    price: 18,
    description: '清爽开胃，酸辣可口',
    ingredients: '黄瓜、蒜末、辣椒',
    tags: ['清爽'],
    status: 'on',
    isRecommended: false,
    stock: 80,
    sort: 1
  },
  {
    name: '皮蛋豆腐',
    price: 22,
    description: '口感细腻，营养丰富',
    ingredients: '皮蛋、嫩豆腐、葱花',
    tags: ['清爽'],
    status: 'on',
    isRecommended: false,
    stock: 60,
    sort: 2
  },
  {
    name: '夫妻肺片',
    price: 42,
    description: '麻辣鲜香，口感爽滑',
    ingredients: '牛肉、牛肚、牛杂',
    tags: ['经典', '辣'],
    status: 'on',
    isRecommended: true,
    stock: 25,
    sort: 3
  },
  {
    name: '酸辣土豆丝',
    price: 22,
    description: '酸辣开胃，脆爽可口',
    ingredients: '土豆、干辣椒、醋',
    tags: ['清爽'],
    status: 'on',
    isRecommended: false,
    stock: 90,
    sort: 4
  },
  {
    name: '可乐',
    price: 8,
    description: '冰爽可乐',
    tags: ['冷饮'],
    status: 'on',
    isRecommended: false,
    stock: 200,
    sort: 1
  },
  {
    name: '柠檬水',
    price: 12,
    description: '新鲜柠檬，清新解渴',
    tags: ['冷饮', '热饮'],
    status: 'on',
    isRecommended: false,
    stock: 150,
    sort: 2
  },
  {
    name: '热奶茶',
    price: 18,
    description: '香浓奶茶，温暖身心',
    tags: ['热饮'],
    status: 'on',
    isRecommended: true,
    stock: 100,
    sort: 3
  },
  {
    name: '酸梅汤',
    price: 10,
    description: '酸甜可口，消暑解渴',
    tags: ['冷饮'],
    status: 'on',
    isRecommended: false,
    stock: 120,
    sort: 4
  },
  {
    name: '米饭',
    price: 3,
    description: '香喷喷的白米饭',
    tags: ['必点'],
    status: 'on',
    isRecommended: false,
    stock: 500,
    sort: 1
  },
  {
    name: '蛋炒饭',
    price: 18,
    description: '粒粒分明，蛋香四溢',
    ingredients: '米饭、鸡蛋、葱花',
    tags: ['主食'],
    status: 'on',
    isRecommended: false,
    stock: 80,
    sort: 2
  },
  {
    name: '扬州炒饭',
    price: 28,
    description: '配料丰富，色香味俱全',
    ingredients: '米饭、虾仁、火腿、豌豆',
    tags: ['主食'],
    status: 'on',
    isRecommended: true,
    stock: 50,
    sort: 3
  },
  {
    name: '牛肉面',
    price: 32,
    description: '汤鲜味美，牛肉软烂',
    ingredients: '面条、牛肉、香菜',
    tags: ['主食'],
    status: 'on',
    isRecommended: false,
    stock: 40,
    sort: 4
  }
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

const initMockData = async () => {
  try {
    await connect();
    console.log('开始初始化Mock数据...');

    const existingAdmin = await Admin.findOne({ username: process.env.ADMIN_USERNAME });
    if (!existingAdmin) {
      const admin = new Admin({
        username: process.env.ADMIN_USERNAME,
        password: process.env.ADMIN_PASSWORD
      });
      await admin.save();
      console.log('✅ 默认管理员账号创建成功');
    } else {
      console.log('ℹ️  管理员账号已存在');
    }

    const existingStore = await Store.findOne();
    if (!existingStore) {
      await Store.create({
        name: '美味餐厅',
        description: '正宗川菜，美味可口',
        businessHours: '10:00 - 22:00',
        status: 'open',
        address: '北京市朝阳区xxx路xxx号',
        phone: '13800138000'
      });
      console.log('✅ 默认门店信息创建成功');
    } else {
      console.log('ℹ️  门店信息已存在');
    }

    const categoryNames = ['热菜', '凉菜', '饮品', '主食'];
    const categories = [];
    for (let i = 0; i < categoryNames.length; i++) {
      let category = await Category.findOne({ name: categoryNames[i] });
      if (!category) {
        category = await Category.create({ name: categoryNames[i], sort: i });
        console.log(`✅ 分类 ${categoryNames[i]} 创建成功`);
      } else {
        console.log(`ℹ️  分类 ${categoryNames[i]} 已存在`);
      }
      categories.push(category);
    }

    const existingDishes = await Dish.countDocuments();
    if (existingDishes === 0) {
      const categoryMap = {
        '热菜': categories[0]._id,
        '凉菜': categories[1]._id,
        '饮品': categories[2]._id,
        '主食': categories[3]._id
      };

      const dishCategoryMap = {
        '宫保鸡丁': '热菜',
        '麻婆豆腐': '热菜',
        '水煮鱼': '热菜',
        '回锅肉': '热菜',
        '凉拌黄瓜': '凉菜',
        '皮蛋豆腐': '凉菜',
        '夫妻肺片': '凉菜',
        '酸辣土豆丝': '凉菜',
        '可乐': '饮品',
        '柠檬水': '饮品',
        '热奶茶': '饮品',
        '酸梅汤': '饮品',
        '米饭': '主食',
        '蛋炒饭': '主食',
        '扬州炒饭': '主食',
        '牛肉面': '主食'
      };

      for (const dish of mockDishes) {
        const categoryName = dishCategoryMap[dish.name];
        const dishData = {
          ...dish,
          categoryId: categoryMap[categoryName]
        };
        await Dish.create(dishData);
      }
      console.log(`✅ ${mockDishes.length} 道菜品创建成功`);
    } else {
      console.log('ℹ️  菜品数据已存在');
    }

    const existingTables = await Table.countDocuments();
    if (existingTables === 0) {
      for (const table of mockTables) {
        await Table.create(table);
      }
      console.log(`✅ ${mockTables.length} 个桌台创建成功`);
    } else {
      console.log('ℹ️  桌台数据已存在');
    }

    console.log('\n🎉 Mock数据初始化完成!');
    console.log('\n📋 测试账号:');
    console.log(`   用户名: ${process.env.ADMIN_USERNAME}`);
    console.log(`   密码: ${process.env.ADMIN_PASSWORD}`);
    console.log('\n🍽️  测试数据:');
    console.log('   - 16道菜品（热菜/凉菜/饮品/主食）');
    console.log('   - 8个桌台（2人桌2个，4人桌3个，6人桌1个，8人桌1个，10人桌1个）');
    console.log('   - 门店信息已配置');

    await disconnect();
    process.exit(0);
  } catch (error) {
    console.error('❌ 初始化失败:', error);
    await disconnect();
    process.exit(1);
  }
};

initMockData();
