const app = getApp();

Page({
  data: {
    orderId: '',
    order: null
  },

  onLoad(options) {
    if (options.orderId) {
      this.setData({ orderId: options.orderId });
      this.loadOrderDetail(options.orderId);
    }
  },

  loadOrderDetail(orderId) {
    wx.showLoading({ title: '加载中...' });
    wx.request({
      url: `${app.globalData.baseUrl}/orders/${orderId}`,
      method: 'GET',
      success: (res) => {
        wx.hideLoading();
        if (res.statusCode === 200) {
          const order = res.data;
          order.totalAmountText = order.totalAmount.toFixed(2);
          this.setData({ order });
        }
      },
      fail: () => {
        wx.hideLoading();
        wx.showToast({ title: '加载失败', icon: 'none' });
      }
    });
  },

  goToIndex() {
    wx.switchTab({ url: '/pages/index/index' });
  },

  goToCart() {
    wx.switchTab({ url: '/pages/cart/cart' });
  }
});
