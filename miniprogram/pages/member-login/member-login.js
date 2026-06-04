const app = getApp();
const api = require('../../utils/api.js');

Page({
  data: {
    phone: '',
    password: '',
    loading: false,
    agreeProtocol: false
  },

  onLoad(options) {
    if (app.isMemberLoggedIn()) {
      wx.switchTab({ url: '/pages/member/member' });
    }
  },

  onPhoneInput(e) {
    this.setData({ phone: e.detail.value });
  },

  onPasswordInput(e) {
    this.setData({ password: e.detail.value });
  },

  toggleProtocol() {
    this.setData({ agreeProtocol: !this.data.agreeProtocol });
  },

  validatePhone(phone) {
    const phoneRegex = /^1[3-9]\d{9}$/;
    return phoneRegex.test(phone);
  },

  handleLogin() {
    const { phone, password, agreeProtocol } = this.data;

    if (!agreeProtocol) {
      wx.showToast({ title: '请先同意用户协议', icon: 'none' });
      return;
    }

    if (!this.validatePhone(phone)) {
      wx.showToast({ title: '请输入正确的手机号', icon: 'none' });
      return;
    }

    if (!password || password.length < 6) {
      wx.showToast({ title: '密码不能少于6位', icon: 'none' });
      return;
    }

    this.setData({ loading: true });
    api.member.login(phone, password)
      .then(res => {
        const data = res.data || res;
        app.setMemberInfo(data.member, data.token);
        wx.showToast({ title: '登录成功', icon: 'success' });
        setTimeout(() => {
          wx.switchTab({ url: '/pages/member/member' });
        }, 1000);
      })
      .catch(err => {
        this.setData({ loading: false });
      });
  },

  handleQuickLogin() {
    const { agreeProtocol } = this.data;

    if (!agreeProtocol) {
      wx.showToast({ title: '请先同意用户协议', icon: 'none' });
      return;
    }

    wx.getPhoneNumber({
      success: (res) => {
        if (res.errMsg === 'getPhoneNumber:ok') {
          this.setData({ loading: true });
          api.member.quickLogin(res.code)
            .then(result => {
              const data = result.data || result;
              app.setMemberInfo(data.member, data.token);
              wx.showToast({ title: '登录成功', icon: 'success' });
              setTimeout(() => {
                wx.switchTab({ url: '/pages/member/member' });
              }, 1000);
            })
            .catch(err => {
              this.setData({ loading: false });
            });
        } else {
          wx.showToast({ title: '已取消授权', icon: 'none' });
        }
      },
      fail: () => {
        wx.showToast({ title: '获取手机号失败', icon: 'none' });
      }
    });
  },

  goToRegister() {
    wx.navigateTo({ url: '/pages/member-register/member-register' });
  },

  showProtocol() {
    wx.showModal({
      title: '用户协议',
      content: '欢迎使用会员服务。使用本服务即表示您同意我们的服务条款和隐私政策。',
      showCancel: false
    });
  }
});
