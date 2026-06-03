const app = getApp();

Page({
  data: {
    cartItems: [],
    totalAmount: 0,
    totalCount: 0,
    tableId: '',
    tableNumber: '',
    tables: [],
    showTableSelector: false,
    remark: '',
    isStoreOpen: true
  },

  onShow() {
    this.loadCartData();
    this.checkStoreStatus();
  },

  checkStoreStatus() {
    wx.request({
      url: `${app.globalData.baseUrl}/store`,
      method: 'GET',
      success: (res) => {
        if (res.statusCode === 200) {
          this.setData({ isStoreOpen: res.data.status === 'open' });
        }
      }
    });
  },

  loadCartData() {
    const cartItems = app.globalData.cart;
    const totalAmount = app.getCartTotal();
    const totalCount = app.getCartCount();
    const tableId = app.globalData.tableId;
    const tableNumber = app.globalData.tableNumber;

    this.setData({
      cartItems,
      totalAmount,
      totalCount,
      tableId,
      tableNumber
    });

    if (!tableId) {
      this.loadTables();
    }
  },

  loadTables() {
    wx.request({
      url: `${app.globalData.baseUrl}/tables`,
      method: 'GET',
      success: (res) => {
        if (res.statusCode === 200) {
          this.setData({ tables: res.data });
        }
      }
    });
  },

  decreaseItem(e) {
    const { dishId, specName } = e.currentTarget.dataset;
    const item = this.data.cartItems.find(
      i => i.dishId === dishId && i.specName === specName
    );
    
    if (item && item.quantity > 1) {
      app.updateCartItem(dishId, specName, item.quantity - 1);
      this.loadCartData();
    }
  },

  increaseItem(e) {
    const { dishId, specName } = e.currentTarget.dataset;
    const item = this.data.cartItems.find(
      i => i.dishId === dishId && i.specName === specName
    );
    
    if (item) {
      app.updateCartItem(dishId, specName, item.quantity + 1);
      this.loadCartData();
    }
  },

  removeItem(e) {
    const { dishId, specName } = e.currentTarget.dataset;
    
    wx.showModal({
      title: '提示',
      content: '确定要删除该商品吗？',
      success: (res) => {
        if (res.confirm) {
          app.removeFromCart(dishId, specName);
          this.loadCartData();
        }
      }
    });
  },

  clearCart() {
    if (this.data.cartItems.length === 0) return;
    
    wx.showModal({
      title: '提示',
      content: '确定要清空购物车吗？',
      success: (res) => {
        if (res.confirm) {
          app.clearCart();
          this.loadCartData();
        }
      }
    });
  },

  toggleTableSelector() {
    if (this.data.tables.length === 0) {
      this.loadTables();
    }
    this.setData({ showTableSelector: !this.data.showTableSelector });
  },

  selectTable(e) {
    const table = e.currentTarget.dataset.table;
    app.setTableInfo(table._id, table.tableNumber);
    this.setData({
      tableId: table._id,
      tableNumber: table.tableNumber,
      showTableSelector: false
    });
  },

  onRemarkInput(e) {
    this.setData({ remark: e.detail.value });
  },

  submitOrder() {
    if (!this.data.isStoreOpen) {
      wx.showToast({ title: '门店已暂停营业', icon: 'none' });
      return;
    }

    if (this.data.cartItems.length === 0) {
      wx.showToast({ title: '请先添加商品', icon: 'none' });
      return;
    }

    if (!this.data.tableId) {
      wx.showToast({ title: '请选择桌台', icon: 'none' });
      this.setData({ showTableSelector: true });
      return;
    }

    wx.showModal({
      title: '确认下单',
      content: `桌台：${this.data.tableNumber}号\n共计：${this.data.totalCount}件商品\n金额：¥${this.data.totalAmount.toFixed(2)}`,
      success: (res) => {
        if (res.confirm) {
          this.doSubmitOrder();
        }
      }
    });
  },

  doSubmitOrder() {
    wx.showLoading({ title: '提交中...' });

    const orderData = {
      tableId: this.data.tableId,
      items: this.data.cartItems.map(item => ({
        dishId: item.dishId,
        dishName: item.dishName,
        dishImage: item.dishImage,
        specName: item.specName,
        price: item.price,
        quantity: item.quantity,
        subtotal: item.subtotal
      })),
      totalAmount: this.data.totalAmount,
      remark: this.data.remark
    };

    wx.request({
      url: `${app.globalData.baseUrl}/orders`,
      method: 'POST',
      data: orderData,
      success: (res) => {
        wx.hideLoading();
        if (res.statusCode === 201) {
          app.clearCart();
          wx.redirectTo({
            url: `/pages/order-result/order-result?orderId=${res.data._id}`
          });
        } else {
          wx.showToast({ 
            title: res.data.message || '下单失败', 
            icon: 'none' 
          });
        }
      },
      fail: () => {
        wx.hideLoading();
        wx.showToast({ title: '网络错误', icon: 'none' });
      }
    });
  }
});
