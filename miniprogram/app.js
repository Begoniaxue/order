App({
  globalData: {
    baseUrl: 'http://localhost:3003/api',
    tableId: '',
    tableNumber: '',
    cart: [],
    storeInfo: null,
    token: '',
    user: null,
    member: null,
    memberToken: '',
    groupNo: '',
    isAddonMode: false,
    addonOrderId: ''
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

    const member = wx.getStorageSync('member') || null;
    const memberToken = wx.getStorageSync('memberToken') || '';
    this.globalData.member = member;
    this.globalData.memberToken = memberToken;
  },

  isLoggedIn() {
    return !!this.globalData.token;
  },

  isMemberLoggedIn() {
    return !!this.globalData.memberToken && !!this.globalData.member;
  },

  getMemberDiscount() {
    if (!this.isMemberLoggedIn() || !this.globalData.member || !this.globalData.member.level) {
      return 1;
    }
    const level = this.globalData.member.level;
    return level.discount || 1;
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

  clearMemberInfo() {
    this.globalData.member = null;
    this.globalData.memberToken = '';
    wx.removeStorageSync('member');
    wx.removeStorageSync('memberToken');
  },

  setMemberInfo(member, token) {
    this.globalData.member = member;
    this.globalData.memberToken = token;
    wx.setStorageSync('member', member);
    wx.setStorageSync('memberToken', token);
  },

  clearAddonMode() {
    this.globalData.isAddonMode = false;
    this.globalData.addonOrderId = '';
  },

  addToCart(dish, spec = null, quantity = 1, remark = '') {
    const cart = [...this.globalData.cart];
    const specName = spec ? spec.name : '默认';
    const isMember = this.isMemberLoggedIn();
    const originalPrice = spec ? spec.price : dish.price;
    const memberPrice = isMember && dish.memberPrice ? dish.memberPrice : null;
    const price = memberPrice || originalPrice;
    const remarkValue = remark || '';
    
    const existingIndex = cart.findIndex(
      item => item.dishId === dish._id && item.specName === specName && (item.remark || '') === remarkValue
    );
    
    if (existingIndex > -1) {
      cart[existingIndex].quantity += quantity;
      cart[existingIndex].subtotal = cart[existingIndex].quantity * cart[existingIndex].price;
    } else {
      const item = {
        dishId: dish._id,
        dishName: dish.name,
        dishImage: dish.image,
        specName: specName,
        price: price,
        quantity: quantity,
        subtotal: price * quantity,
        remark: remarkValue
      };
      if (memberPrice) {
        item.memberPrice = memberPrice;
        item.originalPrice = originalPrice;
      }
      cart.push(item);
    }
    
    this.globalData.cart = cart;
    wx.setStorageSync('cart', cart);
    return cart;
  },

  updateCartItem(dishId, specName, quantity, remark) {
    const cart = [...this.globalData.cart];
    const remarkValue = remark || '';
    const index = cart.findIndex(
      item => item.dishId === dishId && item.specName === specName && (item.remark || '') === remarkValue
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

  removeFromCart(dishId, specName, remark) {
    const remarkValue = remark || '';
    const cart = this.globalData.cart.filter(
      item => !(item.dishId === dishId && item.specName === specName && (item.remark || '') === remarkValue)
    );
    this.globalData.cart = cart;
    wx.setStorageSync('cart', cart);
    return cart;
  },

  updateCartItemRemark(dishId, specName, oldRemark, newRemark) {
    const cart = [...this.globalData.cart];
    const oldRemarkValue = oldRemark || '';
    const index = cart.findIndex(
      item => item.dishId === dishId && item.specName === specName && (item.remark || '') === oldRemarkValue
    );
    
    if (index > -1) {
      cart[index].remark = newRemark;
    }
    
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
