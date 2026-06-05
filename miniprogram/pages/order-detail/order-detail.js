const app = getApp();
const api = require('../../utils/api.js');

Page({
  data: {
    orderId: '',
    order: null,
    mainItems: [],
    addonOrders: [],
    hasRefundableItems: false,
    showDiscountDetail: false,
    statusText: {
      pending: '待确认',
      confirmed: '已确认',
      preparing: '制作中',
      served: '已出餐',
      completed: '已完成',
      cancelled: '已取消'
    }
  },

  onLoad(options) {
    if (options.id) {
      this.setData({ orderId: options.id });
      this.loadOrderDetail(options.id);
    }
  },

  onShow() {
    if (this.data.orderId) {
      this.loadOrderDetail(this.data.orderId);
    }
  },

  async loadOrderDetail(orderId) {
    wx.showLoading({ title: '加载中...' });

    try {
      const res = await api.order.getById(orderId);
      const order = res;
      
      order.totalAmountText = order.totalAmount ? order.totalAmount.toFixed(2) : '0.00';
      order.originalAmountText = order.originalAmount ? order.originalAmount.toFixed(2) : '0.00';
      order.discountAmount = order.originalAmount && order.totalAmount 
        ? (order.originalAmount - order.totalAmount).toFixed(2) 
        : '0.00';
      order.memberDiscountDisplay = order.memberDiscount ? (order.memberDiscount * 10).toFixed(1) : '0';
      order.memberDiscountAmount = order.originalAmount && order.memberDiscount
        ? (order.originalAmount * (1 - order.memberDiscount)).toFixed(2)
        : '0.00';
      order.couponDiscountDisplay = order.couponDiscount ? order.couponDiscount.toFixed(2) : '0.00';
      order.pointsDiscountDisplay = order.pointsDiscount ? order.pointsDiscount.toFixed(2) : '0.00';
      
      const items = order.items || [];
      const mainItems = items.filter(item => !item.isAddon);
      const addonItems = items.filter(item => item.isAddon);
      
      const addonOrders = [];
      if (addonItems.length > 0) {
        addonOrders.push({
          _id: 'addon_' + Date.now(),
          addonTime: '加菜',
          items: addonItems,
          totalAmount: addonItems.reduce((sum, item) => sum + (item.price * item.quantity), 0).toFixed(2)
        });
      }

      const hasRefundableItems = items.some(item => 
        item.status !== 'served' && item.status !== 'cancelled' && item.status !== 'refunded'
      );

      this.setData({
        order,
        mainItems,
        addonOrders,
        hasRefundableItems
      });
    } catch (err) {
      console.error('加载订单详情失败:', err);
      wx.showToast({ title: '加载失败', icon: 'none' });
    } finally {
      wx.hideLoading();
    }
  },

  goAddDish() {
    app.setAddonMode(this.data.orderId);
    app.clearCart();
    wx.switchTab({ url: '/pages/index/index' });
  },

  goRefund() {
    wx.navigateTo({
      url: `/pages/refund-request/refund-request?orderId=${this.data.orderId}`
    });
  },

  toggleDiscountDetail() {
    this.setData({ showDiscountDetail: !this.data.showDiscountDetail });
  },

  getItemStatusText(status) {
    const statusMap = {
      pending: '待出餐',
      preparing: '制作中',
      served: '已出餐',
      cancelled: '已取消',
      refunded: '已退款'
    };
    return statusMap[status] || status;
  },

  getItemStatusClass(status) {
    const classMap = {
      pending: 'status-pending',
      preparing: 'status-preparing',
      served: 'status-served',
      cancelled: 'status-cancelled',
      refunded: 'status-refunded'
    };
    return classMap[status] || '';
  },

  goToIndex() {
    wx.switchTab({ url: '/pages/index/index' });
  },

  goToCart() {
    wx.switchTab({ url: '/pages/cart/cart' });
  }
});
