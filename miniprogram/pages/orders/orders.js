const app = getApp();

Page({
  data: {
    orders: [],
    filteredOrders: [],
    activeTab: 'all',
    loading: false,
    tableId: '',
    tableNumber: ''
  },

  onLoad() {
    this.loadTableInfo();
  },

  onShow() {
    if (!app.requireLogin('/pages/orders/orders')) {
      return;
    }

    this.loadOrders();
  },

  loadTableInfo() {
    const tableId = app.globalData.tableId;
    const tableNumber = app.globalData.tableNumber;
    this.setData({ tableId, tableNumber });
  },

  loadOrders() {
    const { tableId } = this.data;
    
    if (!tableId) {
      wx.showToast({ title: '请先选择桌台', icon: 'none' });
      return;
    }

    this.setData({ loading: true });

    wx.request({
      url: `${app.globalData.baseUrl}/orders/table/${tableId}`,
      method: 'GET',
      success: (res) => {
        this.setData({ loading: false });
        if (res.statusCode === 200) {
          const orders = res.data.map(order => ({
            ...order,
            totalAmountText: order.totalAmount.toFixed(2),
            statusText: this.getStatusText(order.status),
            statusColor: this.getStatusColor(order.status)
          }));
          this.setData({ orders });
          this.filterOrders();
        }
      },
      fail: () => {
        this.setData({ loading: false });
        wx.showToast({ title: '加载失败', icon: 'none' });
      }
    });
  },

  switchTab(e) {
    const tab = e.currentTarget.dataset.tab;
    this.setData({ activeTab: tab });
    this.filterOrders();
  },

  filterOrders() {
    const { orders, activeTab } = this.data;
    let filtered = orders;

    if (activeTab !== 'all') {
      if (activeTab === 'pending_payment') {
        filtered = orders.filter(o => o.status === 'pending_payment');
      } else if (activeTab === 'processing') {
        filtered = orders.filter(o => ['pending', 'confirmed', 'preparing', 'ready', 'served'].includes(o.status));
      } else if (activeTab === 'completed') {
        filtered = orders.filter(o => ['completed', 'cancelled', 'refunded'].includes(o.status));
      }
    }

    this.setData({ filteredOrders: filtered });
  },

  getStatusText(status) {
    const texts = {
      'pending_payment': '待支付',
      'pending': '待接单',
      'confirmed': '已接单',
      'preparing': '制作中',
      'ready': '待上餐',
      'served': '已上餐',
      'completed': '已完成',
      'cancelled': '已取消',
      'refunded': '已退款'
    };
    return texts[status] || status;
  },

  getStatusColor(status) {
    const colors = {
      'pending_payment': '#ff6b35',
      'pending': '#1890ff',
      'confirmed': '#13c2c2',
      'preparing': '#722ed1',
      'ready': '#fa8c16',
      'served': '#52c41a',
      'completed': '#52c41a',
      'cancelled': '#999',
      'refunded': '#999'
    };
    return colors[status] || '#333';
  },

  goToDetail(e) {
    const orderId = e.currentTarget.dataset.id;
    wx.navigateTo({
      url: `/pages/order-detail/order-detail?id=${orderId}`
    });
  },

  onPullDownRefresh() {
    this.loadOrders();
    setTimeout(() => {
      wx.stopPullDownRefresh();
    }, 1000);
  }
});
