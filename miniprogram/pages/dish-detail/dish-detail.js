const app = getApp();

Page({
  data: {
    dish: null,
    currentSpec: null,
    quantity: 1,
    cartCount: 0,
    isStoreOpen: true
  },

  onLoad(options) {
    const dishId = options.id;
    this.loadDishDetail(dishId);
    this.checkStoreStatus();
  },

  onShow() {
    this.setData({ cartCount: app.getCartCount() });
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

  loadDishDetail(dishId) {
    wx.showLoading({ title: '加载中...' });
    wx.request({
      url: `${app.globalData.baseUrl}/dishes/${dishId}`,
      method: 'GET',
      success: (res) => {
        wx.hideLoading();
        if (res.statusCode === 200) {
          const dish = res.data;
          const currentSpec = dish.specs && dish.specs.length > 0 ? dish.specs[0] : null;
          this.setData({ dish, currentSpec });
        }
      },
      fail: () => {
        wx.hideLoading();
        wx.showToast({ title: '加载失败', icon: 'none' });
      }
    });
  },

  selectSpec(e) {
    const spec = e.currentTarget.dataset.spec;
    this.setData({ currentSpec: spec });
  },

  decreaseQuantity() {
    if (this.data.quantity > 1) {
      this.setData({ quantity: this.data.quantity - 1 });
    }
  },

  increaseQuantity() {
    const dish = this.data.dish;
    const currentSpec = this.data.currentSpec;
    const maxStock = currentSpec ? currentSpec.stock : dish.stock;
    
    if (this.data.quantity < maxStock) {
      this.setData({ quantity: this.data.quantity + 1 });
    } else {
      wx.showToast({ title: '库存不足', icon: 'none' });
    }
  },

  addToCart() {
    if (!this.data.isStoreOpen) {
      wx.showToast({ title: '门店已暂停营业', icon: 'none' });
      return;
    }

    const dish = this.data.dish;
    if (dish.status === 'sold_out') {
      wx.showToast({ title: '该菜品已售罄', icon: 'none' });
      return;
    }

    app.addToCart(dish, this.data.currentSpec, this.data.quantity);
    this.setData({ 
      cartCount: app.getCartCount(),
      quantity: 1
    });
    wx.showToast({ title: '已加入购物车', icon: 'success' });
  },

  buyNow() {
    if (!this.data.isStoreOpen) {
      wx.showToast({ title: '门店已暂停营业', icon: 'none' });
      return;
    }

    const dish = this.data.dish;
    if (dish.status === 'sold_out') {
      wx.showToast({ title: '该菜品已售罄', icon: 'none' });
      return;
    }

    app.addToCart(dish, this.data.currentSpec, this.data.quantity);
    wx.switchTab({ url: '/pages/cart/cart' });
  },

  goToCart() {
    wx.switchTab({ url: '/pages/cart/cart' });
  },

  goBack() {
    wx.navigateBack();
  }
});
