const app = getApp();
const api = require('../../utils/api.js');

Page({
  data: {
    balance: 0,
    activities: [],
    loading: false
  },

  onLoad() {
    if (!app.isMemberLoggedIn()) {
      wx.redirectTo({
        url: '/pages/member-login/member-login'
      });
      return;
    }
    this.loadData();
  },

  onShow() {
    if (app.isMemberLoggedIn() && app.globalData.member) {
      this.setData({
        balance: app.globalData.member.storedValue || 0
      });
    }
  },

  loadData() {
    this.setData({ loading: true });
    Promise.all([
      this.loadMemberInfo(),
      this.loadActivities()
    ]).then(() => {
      this.setData({ loading: false });
      wx.stopPullDownRefresh();
    }).catch(() => {
      this.setData({ loading: false });
      wx.stopPullDownRefresh();
    });
  },

  loadMemberInfo() {
    return new Promise((resolve, reject) => {
      api.member.getProfile().then(res => {
        app.setMemberInfo(res, app.globalData.memberToken);
        this.setData({
          balance: res.storedValue || 0
        });
        resolve();
      }).catch(err => {
        reject(err);
      });
    });
  },

  loadActivities() {
    return new Promise((resolve, reject) => {
      api.storedValue.getActivities().then(res => {
        this.setData({
          activities: res || []
        });
        resolve();
      }).catch(err => {
        reject(err);
      });
    });
  },

  onRecharge(e) {
    const activity = e.currentTarget.dataset.activity;
    if (!activity || !activity._id) {
      wx.showToast({ title: '活动信息错误', icon: 'none' });
      return;
    }

    wx.showModal({
      title: '确认充值',
      content: `确认充值¥${activity.amount}，赠送¥${activity.bonusAmount}？`,
      success: (res) => {
        if (res.confirm) {
          this.doRecharge(activity._id);
        }
      }
    });
  },

  doRecharge(activityId) {
    wx.showLoading({ title: '充值中...' });
    api.storedValue.recharge(activityId).then(res => {
      wx.hideLoading();
      if (res.paymentParams) {
        wx.requestPayment({
          ...res.paymentParams,
          success: () => {
            wx.showToast({ title: '充值成功', icon: 'success' });
            this.loadData();
          },
          fail: () => {
            wx.showToast({ title: '支付取消', icon: 'none' });
          }
        });
      } else {
        wx.showToast({ title: '充值成功', icon: 'success' });
        this.loadData();
      }
    }).catch(err => {
      wx.hideLoading();
    });
  },

  goToRecords() {
    wx.navigateTo({
      url: '/pages/recharge-records/recharge-records'
    });
  },

  onPullDownRefresh() {
    this.loadData();
  }
});
