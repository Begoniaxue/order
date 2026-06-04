require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const http = require('http');
const { Server } = require('socket.io');

const authRoutes = require('./routes/auth');
const storeRoutes = require('./routes/store');
const tableRoutes = require('./routes/tables');
const categoryRoutes = require('./routes/categories');
const dishRoutes = require('./routes/dishes');
const orderRoutes = require('./routes/orders');
const memberRoutes = require('./routes/members');
const memberLevelRoutes = require('./routes/memberLevels');
const storedValueRoutes = require('./routes/storedValue');
const couponRoutes = require('./routes/coupons');
const refundRoutes = require('./routes/refunds');
const groupOrderRoutes = require('./routes/groupOrders');
const { connect, disconnect } = require('./config/database');
const Order = require('./models/Order');
const Table = require('./models/Table');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.use((req, res, next) => {
  req.io = io;
  next();
});

app.use('/api/auth', authRoutes);
app.use('/api/store', storeRoutes);
app.use('/api/tables', tableRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/dishes', dishRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/members', memberRoutes);
app.use('/api/member-levels', memberLevelRoutes);
app.use('/api/stored-value', storedValueRoutes);
app.use('/api/coupons', couponRoutes);
app.use('/api/refunds', refundRoutes);
app.use('/api/group-orders', groupOrderRoutes);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Order System API is running' });
});

io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);
  
  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});

const cancelExpiredOrders = async () => {
  try {
    const now = new Date();
    const expiredOrders = await Order.find({
      status: 'pending_payment',
      paymentExpireAt: { $lte: now }
    });
    
    for (const order of expiredOrders) {
      order.status = 'cancelled';
      order.cancelledAt = now;
      order.cancelledReason = '支付超时自动取消';
      await order.save();
      
      const pendingOrders = await Order.find({
        tableId: order.tableId,
        status: { $nin: ['cancelled', 'completed'] }
      });
      
      if (pendingOrders.length === 0) {
        const table = await Table.findById(order.tableId);
        if (table) {
          table.status = 'available';
          await table.save();
        }
      }
      
      io.emit('orderUpdated', order);
      console.log(`Order ${order.orderNumber} cancelled due to payment timeout`);
    }
  } catch (error) {
    console.error('Error cancelling expired orders:', error);
  }
};

setInterval(cancelExpiredOrders, 60 * 1000);

const PORT = process.env.PORT || 3000;

const start = async () => {
  await connect();
  server.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
  });
};

start();

process.on('SIGINT', async () => {
  await disconnect();
  process.exit(0);
});

module.exports = app;
