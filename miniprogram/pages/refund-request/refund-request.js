const app = getApp();
const api = require('../../utils/api.js');

Page({
  data: {
    orderId: '',
    order: null,
    refundableItems: [],
    selectedItems: [],
    totalRefundAmount: 0,
    reasonOptions: [
      { id: 'quality', name: '菜品质量问题' },
      { id: 'wait_long', name: '等待时间过长' },
      { id: 'wrong_dish', name: '上错菜品' },
      { id: 'taste', name: '口味不合' },
      { id: 'allergic', name: '过敏/忌口' },
      { id: 'other', name: '其他原因' }
    ],
    selectedReason: '',
    customReason: '',
    refundMethod: 'original',
    refundMethods: [
      { id: 'original', name: '原路退回', desc: '退回原支付账户' },
      { id: 'balance', name: '退至余额', desc: '退回会员余额账户' }
    ],
    submitting: false
  },

  onLoad(options) {
    if (!app.requireLogin('/pages/refund-request/refund-request')) {
      return;
    }

    if (options.orderId) {
      this.setData({ orderId: options.orderId });
      this.loadOrderDetail(options.orderId);
    } else {
      wx.showToast({ title: '订单信息不存在', icon: 'none' });
      setTimeout(() => wx.navigateBack(), 1500);
    }
  },

  async loadOrderDetail(orderId) {
    wx.showLoading({ title: '加载中...' });

    try {
      const res = await api.order.getById(orderId);
      const order = res;
      
      const refundableItems = (order.items || []).filter(item => 
        item.status !== 'served' && item.status !== 'cancelled'
      ).map(item => ({
        ...item,
        selected: false,
        refundQuantity: item.quantity,
        maxQuantity: item.quantity,
        refundAmount: (item.price * item.quantity).toFixed(2)
      }));

      this.setData({
        order,
        refundableItems
      });
    } catch (err) {
      console.error('加载订单失败:', err);
      wx.showToast({ title: '加载失败', icon: 'none' });
    } finally {
      wx.hideLoading();
    }
  },

  toggleItemSelect(e) {
    const itemId = e.currentTarget.dataset.id;
    const refundableItems = this.data.refundableItems.map(item => {
      if (item._id === itemId) {
        const newSelected = !item.selected;
        return {
          ...item,
          selected: newSelected,
          refundQuantity: newSelected ? item.maxQuantity : 0,
          refundAmount: newSelected ? (item.price * item.maxQuantity).toFixed(2) : '0.00'
        };
      }
      return item;
    });

    this.setData({ refundableItems });
    this.calculateTotalRefund();
  },

  adjustRefundQuantity(e) {
    const { itemId, action } = e.currentTarget.dataset;
    const refundableItems = this.data.refundableItems.map(item => {
      if (item._id === itemId) {
        let newQty = item.refundQuantity;
        if (action === 'increase' && newQty < item.maxQuantity) {
          newQty += 1;
        } else if (action === 'decrease' && newQty > 1) {
          newQty -= 1;
        }
        return {
          ...item,
          refundQuantity: newQty,
          refundAmount: (item.price * newQty).toFixed(2)
        };
      }
      return item;
    });

    this.setData({ refundableItems });
    this.calculateTotalRefund();
  },

  calculateTotalRefund() {
    const selectedItems = this.data.refundableItems.filter(item => item.selected);
    const total = selectedItems.reduce((sum, item) => sum + (item.price * item.refundQuantity), 0);
    
    this.setData({
      selectedItems,
      totalRefundAmount: total.toFixed(2)
    });
  },

  selectReason(e) {
    this.setData({ selectedReason: e.currentTarget.dataset.id });
  },

  onCustomReasonInput(e) {
    this.setData({ customReason: e.detail.value });
  },

  selectRefundMethod(e) {
    this.setData({ refundMethod: e.currentTarget.dataset.id });
  },

  async submitRefund() {
    if (this.data.submitting) return;

    if (this.data.selectedItems.length === 0) {
      wx.showToast({ title: '请选择要退的菜品', icon: 'none' });
      return;
    }

    if (!this.data.selectedReason) {
      wx.showToast({ title: '请选择退菜原因', icon: 'none' });
      return;
    }

    if (this.data.selectedReason === 'other' && !this.data.customReason.trim()) {
      wx.showToast({ title: '请输入具体原因', icon: 'none' });
      return;
    }

    wx.showModal({
      title: '确认退菜',
      content: `确定要申请退菜吗？退款金额：¥${this.data.totalRefundAmount}`,
      success: async (res) => {
        if (res.confirm) {
          await this.doSubmitRefund();
        }
      }
    });
  },

  async doSubmitRefund() {
    this.setData({ submitting: true });
    wx.showLoading({ title: '提交中...' });

    try {
      const reason = this.data.selectedReason === 'other' 
        ? this.data.customReason.trim() 
        : this.data.reasonOptions.find(r => r.id === this.data.selectedReason)?.name;

      const itemPromises = this.data.selectedItems.map(item => 
        api.refund.createRequest(
          this.data.orderId,
          item._id,
          reason,
          (item.price * item.refundQuantity).toFixed(2),
          this.data.refundMethod
        )
      );

      await Promise.all(itemPromises);

      wx.hideLoading();
      wx.showToast({ title: '申请已提交', icon: 'success' });
      
      setTimeout(() => {
        wx.redirectTo({
          url: `/pages/order-detail/order-detail?id=${this.data.orderId}`
        });
      }, 1500);
    } catch (err) {
      wx.hideLoading();
      this.setData({ submitting: false });
      console.error('提交退菜申请失败:', err);
      wx.showToast({ title: '提交失败，请重试', icon: 'none' });
    }
  }
});
