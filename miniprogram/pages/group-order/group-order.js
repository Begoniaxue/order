const app = getApp();
const api = require('../../utils/api.js');

Page({
  data: {
    groupNo: '',
    groupOrder: null,
    members: [],
    items: [],
    totalAmount: 0,
    totalCount: 0,
    showSettleModal: false,
    settleType: 'unified',
    tableNumber: '',
    loading: false
  },

  onLoad(options) {
    if (!app.requireLogin('/pages/group-order/group-order')) {
      return;
    }

    const groupNo = options.groupNo || app.globalData.groupNo;
    if (groupNo) {
      this.setData({ groupNo });
      this.loadGroupOrder(groupNo);
    } else {
      wx.showToast({ title: '拼单号不存在', icon: 'none' });
      setTimeout(() => wx.navigateBack(), 1500);
    }
  },

  onShow() {
    if (this.data.groupNo) {
      this.loadGroupOrder(this.data.groupNo);
    }
  },

  onPullDownRefresh() {
    if (this.data.groupNo) {
      this.loadGroupOrder(this.data.groupNo, true);
    }
  },

  async loadGroupOrder(groupNo, isRefresh = false) {
    if (!isRefresh) {
      wx.showLoading({ title: '加载中...' });
    }

    try {
      const res = await api.groupOrder.getByGroupNo(groupNo);
      const groupOrder = res;
      const members = (groupOrder.members || []).map(member => ({
        ...member,
        avatarChar: member.nickname ? member.nickname.charAt(0) : '用'
      }));
      const items = groupOrder.items || [];
      
      const totalAmount = items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
      const totalCount = items.reduce((sum, item) => sum + item.quantity, 0);

      this.setData({
        groupOrder,
        members,
        items,
        totalAmount: totalAmount.toFixed(2),
        totalCount,
        tableNumber: groupOrder.tableNumber || ''
      });

      app.globalData.groupOrder = groupOrder;
    } catch (err) {
      console.error('加载拼单失败:', err);
    } finally {
      wx.hideLoading();
      if (isRefresh) {
        wx.stopPullDownRefresh();
      }
    }
  },

  copyGroupNo() {
    wx.setClipboardData({
      data: this.data.groupNo,
      success: () => {
        wx.showToast({ title: '拼单号已复制', icon: 'success' });
      }
    });
  },

  goAddDish() {
    wx.switchTab({ url: '/pages/index/index' });
  },

  showSettleOptions() {
    this.setData({ showSettleModal: true });
  },

  hideSettleModal() {
    this.setData({ showSettleModal: false });
  },

  selectSettleType(e) {
    this.setData({ settleType: e.currentTarget.dataset.type });
  },

  async confirmSettle() {
    if (this.data.loading) return;
    
    this.setData({ loading: true });
    wx.showLoading({ title: '结算中...' });

    try {
      const res = await api.groupOrder.settle(
        this.data.groupNo,
        'wechat',
        this.data.settleType
      );
      
      wx.hideLoading();
      wx.showToast({ title: '结算成功', icon: 'success' });
      
      setTimeout(() => {
        wx.redirectTo({
          url: `/pages/order-result/order-result?orderId=${res.orderId}&success=1`
        });
      }, 1500);
    } catch (err) {
      wx.hideLoading();
      this.setData({ loading: false });
      console.error('结算失败:', err);
    }
  },

  async updateItemQuantity(e) {
    const { itemId, action } = e.currentTarget.dataset;
    const item = this.data.items.find(i => i._id === itemId);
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
        success: async (res) => {
          if (res.confirm) {
            await this.removeItem(itemId);
          }
        }
      });
      return;
    }

    try {
      await api.groupOrder.updateItem(this.data.groupNo, itemId, newQuantity);
      this.loadGroupOrder(this.data.groupNo);
    } catch (err) {
      console.error('更新数量失败:', err);
    }
  },

  async removeItem(itemId) {
    try {
      await api.groupOrder.removeItem(this.data.groupNo, itemId);
      this.loadGroupOrder(this.data.groupNo);
      wx.showToast({ title: '已移除', icon: 'success' });
    } catch (err) {
      console.error('移除菜品失败:', err);
    }
  },

  async leaveGroup() {
    wx.showModal({
      title: '提示',
      content: '确定要离开拼单吗？',
      success: async (res) => {
        if (res.confirm) {
          try {
            await api.groupOrder.leave(this.data.groupNo);
            app.clearGroupNo();
            wx.showToast({ title: '已离开拼单', icon: 'success' });
            setTimeout(() => {
              wx.switchTab({ url: '/pages/index/index' });
            }, 1500);
          } catch (err) {
            console.error('离开拼单失败:', err);
          }
        }
      }
    });
  }
});
