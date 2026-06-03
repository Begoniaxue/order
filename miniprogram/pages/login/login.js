const app = getApp();

Page({
  data: {
    tableNumber: '',
    phone: '',
    loading: false,
    tables: [],
    selectedTableId: '',
    redirectUrl: ''
  },

  onLoad(options) {
    if (options.redirect) {
      this.setData({ redirectUrl: decodeURIComponent(options.redirect) });
    }
    this.loadTables();
  },

  loadTables() {
    wx.request({
      url: `${app.globalData.baseUrl}/tables?status=available`,
      method: 'GET',
      success: (res) => {
        if (res.statusCode === 200) {
          this.setData({ tables: res.data });
        }
      }
    });
  },

  onTableNumberInput(e) {
    this.setData({ tableNumber: e.detail.value });
  },

  onPhoneInput(e) {
    this.setData({ phone: e.detail.value });
  },

  onSelectTable(e) {
    const table = e.currentTarget.dataset.table;
    this.setData({
      tableNumber: table.tableNumber,
      selectedTableId: table._id
    });
  },

  onLogin() {
    const { tableNumber, phone, selectedTableId } = this.data;

    if (!tableNumber) {
      wx.showToast({ title: '请输入桌号', icon: 'none' });
      return;
    }

    this.setData({ loading: true });

    wx.request({
      url: `${app.globalData.baseUrl}/auth/mini-login`,
      method: 'POST',
      data: {
        tableNumber,
        phone
      },
      success: (res) => {
        this.setData({ loading: false });
        
        if (res.statusCode === 200) {
          const { token, user } = res.data;
          
          wx.setStorageSync('token', token);
          wx.setStorageSync('user', user);
          app.globalData.token = token;
          app.globalData.user = user;
          
          if (selectedTableId) {
            app.setTableInfo(selectedTableId, tableNumber);
          }
          
          wx.showToast({ title: '登录成功', icon: 'success' });
          
          setTimeout(() => {
            if (this.data.redirectUrl) {
              wx.redirectTo({ url: this.data.redirectUrl });
            } else {
              wx.switchTab({ url: '/pages/index/index' });
            }
          }, 1000);
        } else {
          wx.showToast({ 
            title: res.data.message || '登录失败', 
            icon: 'none' 
          });
        }
      },
      fail: () => {
        this.setData({ loading: false });
        wx.showToast({ title: '网络错误', icon: 'none' });
      }
    });
  }
});
