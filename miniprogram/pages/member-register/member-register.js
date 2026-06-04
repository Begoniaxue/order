const app = getApp();
const api = require('../../utils/api.js');

Page({
  data: {
    phone: '',
    code: '',
    password: '',
    confirmPassword: '',
    loading: false,
    codeLoading: false,
    countdown: 0,
    agreeProtocol: false
  },

  onPhoneInput(e) {
    this.setData({ phone: e.detail.value });
  },

  onCodeInput(e) {
    this.setData({ code: e.detail.value });
  },

  onPasswordInput(e) {
    this.setData({ password: e.detail.value });
  },

  onConfirmPasswordInput(e) {
    this.setData({ confirmPassword: e.detail.value });
  },

  toggleProtocol() {
    this.setData({ agreeProtocol: !this.data.agreeProtocol });
  },

  validatePhone(phone) {
    const phoneRegex = /^1[3-9]\d{9}$/;
    return phoneRegex.test(phone);
  },

  handleSendCode() {
    const { phone, countdown } = this.data;

    if (countdown > 0) {
      return;
    }

    if (!this.validatePhone(phone)) {
      wx.showToast({ title: '请输入正确的手机号', icon: 'none' });
      return;
    }

    this.setData({ codeLoading: true });
    
    setTimeout(() => {
      this.setData({ codeLoading: false, countdown: 60 });
      wx.showToast({ title: '验证码已发送', icon: 'success' });
      this.startCountdown();
    }, 1000);
  },

  startCountdown() {
    const timer = setInterval(() => {
      const countdown = this.data.countdown - 1;
      if (countdown <= 0) {
        clearInterval(timer);
        this.setData({ countdown: 0 });
      } else {
        this.setData({ countdown });
      }
    }, 1000);
  },

  handleRegister() {
    const { phone, code, password, confirmPassword, agreeProtocol } = this.data;

    if (!agreeProtocol) {
      wx.showToast({ title: '请先同意用户协议', icon: 'none' });
      return;
    }

    if (!this.validatePhone(phone)) {
      wx.showToast({ title: '请输入正确的手机号', icon: 'none' });
      return;
    }

    if (!code || code.length !== 6) {
      wx.showToast({ title: '请输入6位验证码', icon: 'none' });
      return;
    }

    if (!password || password.length < 6) {
      wx.showToast({ title: '密码不能少于6位', icon: 'none' });
      return;
    }

    if (password !== confirmPassword) {
      wx.showToast({ title: '两次密码输入不一致', icon: 'none' });
      return;
    }

    this.setData({ loading: true });
    api.member.register({ phone, code, password })
      .then(res => {
        const data = res.data || res;
        app.setMemberInfo(data.member, data.token);
        wx.showToast({ title: '注册成功', icon: 'success' });
        setTimeout(() => {
          wx.switchTab({ url: '/pages/member/member' });
        }, 1000);
      })
      .catch(err => {
        this.setData({ loading: false });
      });
  },

  goToLogin() {
    wx.navigateBack();
  },

  showProtocol() {
    wx.showModal({
      title: '用户协议',
      content: '欢迎使用会员服务。使用本服务即表示您同意我们的服务条款和隐私政策。',
      showCancel: false
    });
  }
});
