const app = getApp();
const api = require('../../utils/api.js');

Page({
  data: {
    member: null,
    cardGradient: 'linear-gradient(135deg, #ff6b35 0%, #ff8c5a 100%)',
    loading: true
  },

  onShow() {
    if (!app.isMemberLoggedIn()) {
      wx.navigateTo({ url: '/pages/member-login/member-login' });
      return;
    }
    this.loadMemberInfo();
  },

  loadMemberInfo() {
    this.setData({ loading: true });
    return api.member.getProfile()
      .then(res => {
        const member = res.data || res;
        const cardGradient = this.getCardGradient(member.level || 1);
        app.setMemberInfo(member, app.globalData.memberToken);
        this.setData({
          member: member,
          cardGradient: cardGradient,
          loading: false
        });
      })
      .catch(err => {
        this.setData({ loading: false });
      });
  },

  getCardGradient(level) {
    const gradients = {
      1: 'linear-gradient(135deg, #c0c0c0 0%, #e8e8e8 100%)',
      2: 'linear-gradient(135deg, #cd7f32 0%, #daa520 100%)',
      3: 'linear-gradient(135deg, #ffd700 0%, #ffec8b 100%)',
      4: 'linear-gradient(135deg, #e5e4e2 0%, #b9f2ff 100%)',
      5: 'linear-gradient(135deg, #ff6b35 0%, #ff8c5a 100%)'
    };
    return gradients[level] || gradients[1];
  },

  formatCardNo(cardNo) {
    if (!cardNo) return '';
    return cardNo.replace(/(\d{4})(?=\d)/g, '$1 ');
  },

  formatDate(dateStr) {
    if (!dateStr) return '永久有效';
    const date = new Date(dateStr);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  },

  goToRecharge() {
    wx.navigateTo({ url: '/pages/recharge/recharge' });
  },

  goToRecords() {
    wx.navigateTo({ url: '/pages/recharge-records/recharge-records' });
  },

  onPullDownRefresh() {
    this.loadMemberInfo().then(() => {
      wx.stopPullDownRefresh();
    });
  }
});
