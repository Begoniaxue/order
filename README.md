# 点餐系统

一个完整的餐饮点餐系统，包含微信小程序（用户端）和Web管理后台（商家端）。

## 项目结构

```
order/
├── server/              # 后端API服务（Node.js + Express + MongoDB）
├── miniprogram/         # 微信小程序（用户端）
├── admin/               # 商家管理后台（React + Ant Design）
└── README.md
```

## 功能特性

### 微信小程序端（用户端）

1. **首页模块**
   - 扫码进入：扫描桌台二维码自动绑定桌台
   - 门店信息展示：名称、营业状态、营业时间、简介
   - 菜品分类展示：支持分类切换
   - 菜品卡片：图片、名称、价格、简介、库存状态
   - 菜品搜索：关键词搜索
   - 推荐菜品：商家设置的推荐菜品优先展示

2. **菜品详情模块**
   - 菜品高清大图、详细介绍
   - 规格选择：支持多规格（大小份、甜度、温度等）
   - 数量增减：库存校验
   - 加入购物车/立即点餐

3. **购物车模块**
   - 实时展示已选菜品、规格、单价、数量、小计
   - 支持增减数量、删除单品、清空购物车
   - 自动校验库存，售罄菜品置灰
   - 下单前确认/修改桌台信息
   - 订单备注功能

### Web管理后台（商家端）

1. **登录模块**
   - 账号密码登录
   - 记住登录状态

2. **数据概览**
   - 今日营业额、订单数、已完成订单、待处理订单
   - 最近订单列表

3. **门店设置**
   - 门店信息配置：名称、简介、营业时间、联系电话
   - 营业状态设置：营业中/暂停营业
   - 订单配置：支付超时、自动完成时间

4. **桌台管理**
   - 新增、编辑、删除桌台
   - 生成桌台二维码（可下载打印）
   - 桌台状态重置（空闲/占用）

5. **分类管理**
   - 新增、编辑、删除菜品分类
   - 分类开关控制
   - 自定义排序

6. **菜品管理**
   - 新增/编辑菜品：名称、分类、图片、价格、简介
   - 规格管理：多规格、价格、库存
   - 菜品状态：上架/下架/售罄
   - 推荐菜品设置
   - 库存管理

7. **订单管理**
   - 订单列表、状态筛选
   - 订单详情查看
   - 订单状态更新
   - 支付状态管理

## 技术栈

### 后端
- Node.js + Express
- MongoDB + Mongoose
- JWT 认证
- QRCode 二维码生成

### 小程序端
- 微信原生小程序
- 微信小程序API

### 管理后台
- React 18
- React Router 6
- Ant Design 5
- Axios
- Vite

## 快速开始

### 环境要求
- Node.js >= 14
- MongoDB >= 4.0

### 1. 启动后端服务

```bash
cd server
npm install

# 初始化数据库（创建默认管理员账号和分类）
node scripts/init.js

# 启动服务
npm run dev
```

后端服务将运行在 `http://localhost:3000`

**默认管理员账号：**
- 用户名：admin
- 密码：admin123

### 2. 启动管理后台

```bash
cd admin
npm install
npm run dev
```

管理后台将运行在 `http://localhost:5173`

### 3. 小程序端配置

1. 在微信开发者工具中导入 `miniprogram` 目录
2. 修改 `app.js` 中的 `baseUrl` 为你的后端地址
3. 配置小程序合法域名（生产环境）

## API 接口

### 认证
- `POST /api/auth/login` - 管理员登录
- `GET /api/auth/profile` - 获取当前登录信息

### 门店
- `GET /api/store` - 获取门店信息
- `PUT /api/store` - 更新门店信息

### 桌台
- `GET /api/tables` - 获取桌台列表
- `GET /api/tables/:id` - 获取桌台详情
- `POST /api/tables` - 创建桌台
- `PUT /api/tables/:id` - 更新桌台
- `DELETE /api/tables/:id` - 删除桌台
- `PUT /api/tables/:id/reset` - 重置桌台状态
- `GET /api/tables/:id/qrcode` - 生成/获取桌台二维码

### 分类
- `GET /api/categories` - 获取分类列表
- `POST /api/categories` - 创建分类
- `PUT /api/categories/:id` - 更新分类
- `DELETE /api/categories/:id` - 删除分类

### 菜品
- `GET /api/dishes` - 获取菜品列表（支持分类、状态、推荐、关键词筛选）
- `GET /api/dishes/:id` - 获取菜品详情
- `POST /api/dishes` - 创建菜品
- `PUT /api/dishes/:id` - 更新菜品
- `DELETE /api/dishes/:id` - 删除菜品
- `PUT /api/dishes/:id/stock` - 更新库存
- `POST /api/dishes/batch/status` - 批量更新状态

### 订单
- `GET /api/orders` - 获取订单列表
- `GET /api/orders/statistics` - 获取订单统计
- `GET /api/orders/:id` - 获取订单详情
- `POST /api/orders` - 创建订单（小程序端）
- `PUT /api/orders/:id/status` - 更新订单状态
- `PUT /api/orders/:id/payment` - 更新支付状态
- `DELETE /api/orders/:id` - 删除订单

## 部署说明

### 后端部署
1. 安装 Node.js 和 MongoDB
2. 配置环境变量（修改 `.env` 文件）
3. 使用 PM2 或 systemd 守护进程
4. 配置 Nginx 反向代理

### 小程序部署
1. 在微信公众平台注册小程序
2. 配置服务器域名
3. 上传代码并提交审核

### 管理后台部署
1. 执行 `npm run build` 构建
2. 将 `dist` 目录部署到静态文件服务器
3. 配置 Nginx 或其他 Web 服务器

## 注意事项

1. **安全**：生产环境请修改默认密码和JWT密钥
2. **图片上传**：当前版本使用URL方式，可扩展支持本地上传
3. **支付**：当前版本未集成微信支付，需根据需求自行接入
4. **实时通知**：可扩展使用WebSocket实现订单实时推送

## License

MIT
