const app = getApp();
const api = require('../../utils/api.js');

Page({
  data: {
    member: null,
    balance: 0,
    points: 0,
    couponCount: 0,
    loading: true
  },

  onShow() {
    if (!app.isMemberLoggedIn()) {
      wx.navigateTo({ url: '/pages/member-login/member-login' });
      return;
    }
    this.loadMemberInfo();
  },

  onPullDownRefresh() {
    this.loadMemberInfo().then(() => {
      wx.stopPullDownRefresh();
    });
  },

  loadMemberInfo() {
    this.setData({ loading: true });
    return api.member.getProfile()
      .then(res => {
        const member = res.data || res;
        app.setMemberInfo(member, app.globalData.memberToken);
        this.setData({
          member: member,
          balance: member.balance || 0,
          points: member.points || 0,
          couponCount: member.couponCount || 0,
          loading: false
        });
      })
      .catch(err => {
        this.setData({ loading: false });
      });
  },

  goToMemberCard() {
    wx.navigateTo({ url: '/pages/member-card/member-card' });
  },

  goToRecharge() {
    wx.navigateTo({ url: '/pages/recharge/recharge' });
  },

  goToPointsMall() {
    wx.navigateTo({ url: '/pages/points-mall/points-mall' });
  },

  goToOrders() {
    wx.switchTab({ url: '/pages/orders/orders' });
  },

  goToRecords() {
    wx.navigateTo({ url: '/pages/points-records/points-records' });
  },

  goToCoupons() {
    wx.navigateTo({ url: '/pages/coupons/coupons' });
  },

  handleLogout() {
    wx.showModal({
      title: '提示',
      content: '确定要退出登录吗？',
      success: (res) => {
        if (res.confirm) {
          app.clearMemberInfo();
          wx.reLaunch({ url: '/pages/member-login/member-login' });
        }
      }
    });
  }
});
