const app = getApp();
const api = require('../../utils/api.js');

Page({
  data: {
    totalPoints: 0,
    records: [],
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
        totalPoints: app.globalData.member.points || 0
      });
    }
  },

  loadData() {
    this.setData({ loading: true });
    Promise.all([
      this.loadMemberInfo(),
      this.loadRecords()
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
          totalPoints: res.points || 0
        });
        resolve();
      }).catch(err => {
        reject(err);
      });
    });
  },

  loadRecords() {
    return new Promise((resolve, reject) => {
      api.member.getRecords('points').then(res => {
        const records = (res || []).map(item => ({
          ...item,
          createdAtDisplay: this.formatDateTime(item.createdAt)
        }));
        this.setData({
          records
        });
        resolve();
      }).catch(err => {
        reject(err);
      });
    });
  },

  formatDateTime(dateString) {
    if (!dateString) return '';
    const date = new Date(dateString);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${year}-${month}-${day} ${hours}:${minutes}`;
  },

  getTypeLabel(type) {
    return type === 'earn' ? '获得' : '支出';
  },

  onPullDownRefresh() {
    this.loadData();
  }
});
