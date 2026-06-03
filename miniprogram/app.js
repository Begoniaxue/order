App({
  globalData: {
    baseUrl: 'http://localhost:3000/api',
    tableId: '',
    tableNumber: '',
    cart: [],
    storeInfo: null,
    token: '',
    user: null
  },

  onLaunch() {
    const cart = wx.getStorageSync('cart') || [];
    this.globalData.cart = cart;
    
    const tableId = wx.getStorageSync('tableId') || '';
    const tableNumber = wx.getStorageSync('tableNumber') || '';
    this.globalData.tableId = tableId;
    this.globalData.tableNumber = tableNumber;

    const token = wx.getStorageSync('token') || '';
    const user = wx.getStorageSync('user') || null;
    this.globalData.token = token;
    this.globalData.user = user;
  },

  isLoggedIn() {
    return !!this.globalData.token;
  },

  requireLogin(redirectUrl) {
    if (!this.isLoggedIn()) {
      const url = redirectUrl ? 
        `/pages/login/login?redirect=${encodeURIComponent(redirectUrl)}` : 
        '/pages/login/login';
      wx.redirectTo({ url });
      return false;
    }
    return true;
  },

  logout() {
    this.globalData.token = '';
    this.globalData.user = null;
    wx.removeStorageSync('token');
    wx.removeStorageSync('user');
    wx.redirectTo({ url: '/pages/login/login' });
  },

  addToCart(dish, spec = null, quantity = 1) {
    const cart = [...this.globalData.cart];
    const specName = spec ? spec.name : '默认';
    const price = spec ? spec.price : dish.price;
    
    const existingIndex = cart.findIndex(
      item => item.dishId === dish._id && item.specName === specName
    );
    
    if (existingIndex > -1) {
      cart[existingIndex].quantity += quantity;
      cart[existingIndex].subtotal = cart[existingIndex].quantity * cart[existingIndex].price;
    } else {
      cart.push({
        dishId: dish._id,
        dishName: dish.name,
        dishImage: dish.image,
        specName: specName,
        price: price,
        quantity: quantity,
        subtotal: price * quantity
      });
    }
    
    this.globalData.cart = cart;
    wx.setStorageSync('cart', cart);
    return cart;
  },

  updateCartItem(dishId, specName, quantity) {
    const cart = [...this.globalData.cart];
    const index = cart.findIndex(
      item => item.dishId === dishId && item.specName === specName
    );
    
    if (index > -1) {
      if (quantity <= 0) {
        cart.splice(index, 1);
      } else {
        cart[index].quantity = quantity;
        cart[index].subtotal = quantity * cart[index].price;
      }
    }
    
    this.globalData.cart = cart;
    wx.setStorageSync('cart', cart);
    return cart;
  },

  removeFromCart(dishId, specName) {
    const cart = this.globalData.cart.filter(
      item => !(item.dishId === dishId && item.specName === specName)
    );
    this.globalData.cart = cart;
    wx.setStorageSync('cart', cart);
    return cart;
  },

  clearCart() {
    this.globalData.cart = [];
    wx.setStorageSync('cart', []);
    return [];
  },

  getCartTotal() {
    return this.globalData.cart.reduce((total, item) => total + item.subtotal, 0);
  },

  getCartCount() {
    return this.globalData.cart.reduce((count, item) => count + item.quantity, 0);
  },

  setTableInfo(tableId, tableNumber) {
    this.globalData.tableId = tableId;
    this.globalData.tableNumber = tableNumber;
    wx.setStorageSync('tableId', tableId);
    wx.setStorageSync('tableNumber', tableNumber);
  }
});
