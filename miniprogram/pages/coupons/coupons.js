const app = getApp();
const api = require('../../utils/api.js');

Page({
  data: {
    currentTab: 'unused',
    coupons: [],
    loading: false
  },

  onLoad() {
    if (!app.isMemberLoggedIn()) {
      wx.redirectTo({
        url: '/pages/member-login/member-login'
      });
      return;
    }
    this.loadCoupons();
  },

  loadCoupons() {
    this.setData({ loading: true });
    api.coupon.getCoupons(this.data.currentTab).then(res => {
      const coupons = (res || []).map(item => ({
        ...item,
        expireAtDisplay: item.expireAt ? this.formatDate(item.expireAt) : '长期有效'
      }));
      this.setData({
        coupons,
        loading: false
      });
      wx.stopPullDownRefresh();
    }).catch(err => {
      this.setData({ loading: false });
      wx.stopPullDownRefresh();
    });
  },

  switchTab(e) {
    const tab = e.currentTarget.dataset.tab;
    this.setData({ currentTab: tab });
    this.loadCoupons();
  },

  formatDate(dateString) {
    if (!dateString) return '';
    const date = new Date(dateString);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  },

  goToUse(e) {
    const coupon = e.currentTarget.dataset.coupon;
    if (!coupon) return;
    
    if (this.data.currentTab !== 'unused') {
      return;
    }

    wx.showModal({
      title: '使用优惠券',
      content: `是否使用「${coupon.name}」？`,
      success: (res) => {
        if (res.confirm) {
          wx.switchTab({
            url: '/pages/index/index'
          });
        }
      }
    });
  },

  getCouponTypeLabel(type) {
    const types = {
      'fixed': '满减券',
      'percent': '折扣券',
      'free': '赠菜券'
    };
    return types[type] || '优惠券';
  },

  onPullDownRefresh() {
    this.loadCoupons();
  }
});
