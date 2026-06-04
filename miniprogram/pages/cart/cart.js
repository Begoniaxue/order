const app = getApp();
const api = require('../../utils/api.js');

Page({
  data: {
    cart: [],
    totalAmount: 0,
    totalCount: 0,
    memberDiscount: 1,
    discountedTotal: 0,
    savedAmount: 0,
    isMemberLoggedIn: false,
    isGroupOrder: false,
    groupNo: '',
    isAddonMode: false,
    addonOrderId: '',
    tableNumber: '',
    showRemarkModal: false,
    currentEditItem: null,
    remarkInput: '',
    submitting: false
  },

  onLoad() {
    if (!app.requireLogin('/pages/cart/cart')) {
      return;
    }
    this.loadCartData();
  },

  onShow() {
    if (!app.requireLogin('/pages/cart/cart')) {
      return;
    }
    this.loadCartData();
  },

  loadCartData() {
    const cart = app.globalData.cart || [];
    const isMemberLoggedIn = app.isMemberLoggedIn();
    const memberDiscount = app.getMemberDiscount();
    const isGroupOrder = !!app.globalData.groupNo;
    const isAddonMode = !!app.globalData.isAddonMode;

    const totalAmount = app.getCartTotal();
    const discountedTotal = isMemberLoggedIn ? totalAmount * memberDiscount : totalAmount;
    const savedAmount = totalAmount - discountedTotal;
    const memberDiscountDisplay = (memberDiscount * 10).toFixed(1);

    this.setData({
      cart,
      totalAmount: totalAmount.toFixed(2),
      totalCount: app.getCartCount(),
      isMemberLoggedIn,
      memberDiscount,
      memberDiscountDisplay,
      discountedTotal: discountedTotal.toFixed(2),
      savedAmount: savedAmount.toFixed(2),
      isGroupOrder,
      groupNo: app.globalData.groupNo || '',
      isAddonMode,
      addonOrderId: app.globalData.addonOrderId || '',
      tableNumber: app.globalData.tableNumber || ''
    });
  },

  updateQuantity(e) {
    const { dishId, specName, remark, action } = e.currentTarget.dataset;
    const item = this.data.cart.find(i => i.dishId === dishId && i.specName === specName && i.remark === (remark || ''));
    if (!item) return;

    let newQuantity = item.quantity;
    if (action === 'increase') {
      newQuantity += 1;
    } else if (action === 'decrease') {
      newQuantity -= 1;
    }

    if (newQuantity <= 0) {
      wx.showModal({
        title: '提示',
        content: '确定要移除这个菜品吗？',
        success: (res) => {
          if (res.confirm) {
            app.removeFromCart(dishId, specName, remark);
            this.loadCartData();
          }
        }
      });
      return;
    }

    app.updateCartItem(dishId, specName, newQuantity, remark);
    this.loadCartData();
  },

  openRemarkModal(e) {
    const { dishId, specName, remark } = e.currentTarget.dataset;
    const item = this.data.cart.find(i => i.dishId === dishId && i.specName === specName && i.remark === (remark || ''));
    if (!item) return;

    this.setData({
      showRemarkModal: true,
      currentEditItem: item,
      remarkInput: item.remark || ''
    });
  },

  hideRemarkModal() {
    this.setData({
      showRemarkModal: false,
      currentEditItem: null,
      remarkInput: ''
    });
  },

  onRemarkInput(e) {
    const value = e.detail && e.detail.value !== undefined ? e.detail.value : e.currentTarget.dataset.value;
    this.setData({ remarkInput: value });
  },

  saveRemark() {
    const item = this.data.currentEditItem;
    if (!item) return;

    const oldRemark = item.remark || '';
    const newRemark = this.data.remarkInput.trim();

    if (oldRemark !== newRemark) {
      app.updateCartItemRemark(item.dishId, item.specName, oldRemark, newRemark);
      this.loadCartData();
      wx.showToast({ title: '备注已保存', icon: 'success' });
    }

    this.hideRemarkModal();
  },

  clearCart() {
    if (this.data.cart.length === 0) return;
    
    wx.showModal({
      title: '提示',
      content: '确定要清空购物车吗？',
      success: (res) => {
        if (res.confirm) {
          app.clearCart();
          this.loadCartData();
          wx.showToast({ title: '已清空', icon: 'success' });
        }
      }
    });
  },

  goAddDish() {
    wx.switchTab({ url: '/pages/index/index' });
  },

  async submitOrder() {
    if (this.data.submitting) return;
    if (this.data.cart.length === 0) {
      wx.showToast({ title: '购物车是空的', icon: 'none' });
      return;
    }

    if (!app.globalData.tableId && !this.data.isAddonMode && !this.data.isGroupOrder) {
      wx.showToast({ title: '请先选择桌台', icon: 'none' });
      return;
    }

    wx.showModal({
      title: '确认下单',
      content: this.data.isAddonMode ? '确认加菜吗？' : '确认下单吗？',
      success: async (res) => {
        if (res.confirm) {
          await this.doSubmitOrder();
        }
      }
    });
  },

  async doSubmitOrder() {
    this.setData({ submitting: true });
    wx.showLoading({ title: '提交中...' });

    try {
      const orderData = {
        items: this.data.cart.map(item => ({
          dishId: item.dishId,
          dishName: item.dishName,
          dishImage: item.dishImage,
          specName: item.specName,
          price: item.price,
          quantity: item.quantity,
          remark: item.remark || ''
        })),
        totalAmount: parseFloat(this.data.discountedTotal),
        originalAmount: parseFloat(this.data.totalAmount)
      };

      if (this.data.isMemberLoggedIn) {
        orderData.memberDiscount = this.data.memberDiscount;
        orderData.memberId = app.globalData.member._id;
      }

      if (this.data.isAddonMode) {
        await api.order.addon(this.data.addonOrderId, orderData);
        app.clearAddonMode();
      } else if (this.data.isGroupOrder) {
        const addPromises = this.data.cart.map(item => 
          api.groupOrder.addItem(this.data.groupNo, {
            dishId: item.dishId,
            dishName: item.dishName,
            dishImage: item.dishImage,
            specName: item.specName,
            price: item.price,
            quantity: item.quantity,
            remark: item.remark || ''
          })
        );
        await Promise.all(addPromises);
      } else {
        orderData.tableId = app.globalData.tableId;
        orderData.tableNumber = app.globalData.tableNumber;
        await api.order.create(orderData);
      }

      app.clearCart();
      wx.hideLoading();
      
      wx.showToast({ 
        title: this.data.isAddonMode ? '加菜成功' : '下单成功', 
        icon: 'success' 
      });

      setTimeout(() => {
        if (this.data.isGroupOrder) {
          wx.redirectTo({
            url: `/pages/group-order/group-order?groupNo=${this.data.groupNo}`
          });
        } else if (this.data.isAddonMode) {
          wx.redirectTo({
            url: `/pages/order-detail/order-detail?id=${this.data.addonOrderId}`
          });
        } else {
          wx.switchTab({ url: '/pages/orders/orders' });
        }
      }, 1500);
    } catch (err) {
      wx.hideLoading();
      this.setData({ submitting: false });
      console.error('提交失败:', err);
      wx.showToast({ title: '提交失败，请重试', icon: 'none' });
    }
  },

  goToGroupOrder() {
    if (this.data.groupNo) {
      wx.navigateTo({
        url: `/pages/group-order/group-order?groupNo=${this.data.groupNo}`
      });
    }
  }
});
