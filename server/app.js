require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');

const authRoutes = require('./routes/auth');
const storeRoutes = require('./routes/store');
const tableRoutes = require('./routes/tables');
const categoryRoutes = require('./routes/categories');
const dishRoutes = require('./routes/dishes');
const orderRoutes = require('./routes/orders');
const { connect, disconnect } = require('./config/database');

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.use('/api/auth', authRoutes);
app.use('/api/store', storeRoutes);
app.use('/api/tables', tableRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/dishes', dishRoutes);
app.use('/api/orders', orderRoutes);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Order System API is running' });
});

const PORT = process.env.PORT || 3000;

const start = async () => {
  await connect();
  app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
  });
};

start();

process.on('SIGINT', async () => {
  await disconnect();
  process.exit(0);
});

module.exports = app;
