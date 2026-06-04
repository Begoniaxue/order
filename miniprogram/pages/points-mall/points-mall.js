const app = getApp();
const api = require('../../utils/api.js');

Page({
  data: {
    points: 0,
    currentTab: 'coupons',
    coupons: [],
    dishes: [],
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
        points: app.globalData.member.points || 0
      });
    }
  },

  loadData() {
    this.setData({ loading: true });
    Promise.all([
      this.loadMemberInfo(),
      this.loadExchangeMall()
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
          points: res.points || 0
        });
        resolve();
      }).catch(err => {
        reject(err);
      });
    });
  },

  loadExchangeMall() {
    return new Promise((resolve, reject) => {
      api.coupon.getExchangeMall().then(res => {
        this.setData({
          coupons: res.coupons || [],
          dishes: res.dishes || []
        });
        resolve();
      }).catch(err => {
        reject(err);
      });
    });
  },

  switchTab(e) {
    const tab = e.currentTarget.dataset.tab;
    this.setData({ currentTab: tab });
  },

  onExchangeCoupon(e) {
    const coupon = e.currentTarget.dataset.coupon;
    if (!coupon || !coupon._id) {
      wx.showToast({ title: '优惠券信息错误', icon: 'none' });
      return;
    }

    if (this.data.points < coupon.pointsRequired) {
      wx.showToast({ title: '积分不足', icon: 'none' });
      return;
    }

    wx.showModal({
      title: '确认兑换',
      content: `确认使用${coupon.pointsRequired}积分兑换「${coupon.name}」？`,
      success: (res) => {
        if (res.confirm) {
          this.doExchangeCoupon(coupon._id);
        }
      }
    });
  },

  doExchangeCoupon(templateId) {
    wx.showLoading({ title: '兑换中...' });
    api.coupon.exchangeCoupon(templateId).then(res => {
      wx.hideLoading();
      wx.showToast({ title: '兑换成功', icon: 'success' });
      this.loadData();
    }).catch(err => {
      wx.hideLoading();
    });
  },

  onExchangeDish(e) {
    const dish = e.currentTarget.dataset.dish;
    if (!dish || !dish._id) {
      wx.showToast({ title: '菜品信息错误', icon: 'none' });
      return;
    }

    if (this.data.points < dish.pointsRequired) {
      wx.showToast({ title: '积分不足', icon: 'none' });
      return;
    }

    wx.showModal({
      title: '确认兑换',
      content: `确认使用${dish.pointsRequired}积分兑换「${dish.name}」？`,
      success: (res) => {
        if (res.confirm) {
          this.doExchangeDish(dish._id);
        }
      }
    });
  },

  doExchangeDish(dishId) {
    wx.showLoading({ title: '兑换中...' });
    api.coupon.exchangeDish(dishId).then(res => {
      wx.hideLoading();
      wx.showToast({ title: '兑换成功', icon: 'success' });
      this.loadData();
    }).catch(err => {
      wx.hideLoading();
    });
  },

  goToPointsRecords() {
    wx.navigateTo({
      url: '/pages/points-records/points-records'
    });
  },

  onPullDownRefresh() {
    this.loadData();
  }
});
