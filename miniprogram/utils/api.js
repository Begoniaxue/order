const app = getApp();

const request = (url, method = 'GET', data = {}, useMemberAuth = false) => {
  return new Promise((resolve, reject) => {
    const baseUrl = app.globalData.baseUrl;
    const headers = {
      'content-type': 'application/json'
    };

    if (useMemberAuth && app.globalData.memberToken) {
      headers['Authorization'] = `Bearer ${app.globalData.memberToken}`;
    }

    wx.request({
      url: baseUrl + url,
      method,
      data,
      header: headers,
      success: (res) => {
        if (res.statusCode === 401) {
          app.clearMemberInfo();
          wx.showToast({
            title: '请先登录',
            icon: 'none'
          });
          setTimeout(() => {
            wx.navigateTo({
              url: '/pages/member-login/member-login'
            });
          }, 1000);
          reject(res);
          return;
        }
        if (res.statusCode >= 200 && res.statusCode < 300) {
          resolve(res.data);
        } else {
          wx.showToast({
            title: res.data.message || '请求失败',
            icon: 'none'
          });
          reject(res);
        }
      },
      fail: (err) => {
        wx.showToast({
          title: '网络错误',
          icon: 'none'
        });
        reject(err);
      }
    });
  });
};

module.exports = {
  member: {
    quickLogin: (phone) => request('/members/quick-login', 'POST', { phone }),
    register: (data) => request('/members/register', 'POST', data),
    login: (phone, password) => request('/members/login', 'POST', { phone, password }),
    getProfile: () => request('/members/profile', 'GET', {}, true),
    updateProfile: (data) => request('/members/profile', 'PUT', data, true),
    getRecords: (type) => request(`/members/records?type=${type}`, 'GET', {}, true),
    getOrders: () => request('/members/orders', 'GET', {}, true),
    getStoredValueRecords: () => request('/members/stored-value-records', 'GET', {}, true)
  },

  storedValue: {
    getActivities: () => request('/stored-value/activities', 'GET', {}, true),
    recharge: (activityId, paymentMethod = 'wechat') => 
      request('/stored-value/recharge', 'POST', { activityId, paymentMethod }, true),
    getRecords: () => request('/stored-value/records', 'GET', {}, true)
  },

  coupon: {
    getCoupons: (status = 'unused') => request(`/coupons/member?status=${status}`, 'GET', {}, true),
    getExchangeMall: () => request('/coupons/exchange-mall', 'GET', {}, true),
    exchangeCoupon: (templateId) => 
      request(`/coupons/exchange/${templateId}`, 'POST', {}, true),
    exchangeDish: (dishId) => 
      request(`/coupons/exchange-dish/${dishId}`, 'POST', {}, true)
  },

  refund: {
    createRequest: (orderId, itemId, reason, amount, refundMethod = 'original') =>
      request('/refunds', 'POST', { orderId, itemId, reason, amount, refundMethod }, true),
    getMyRequests: () => request('/refunds/member', 'GET', {}, true)
  },

  groupOrder: {
    create: (tableId) => request('/group-orders', 'POST', { tableId }, true),
    join: (groupNo) => request(`/group-orders/join/${groupNo}`, 'POST', {}, true),
    getByGroupNo: (groupNo) => request(`/group-orders/${groupNo}`, 'GET', {}, true),
    getByTable: (tableId) => request(`/group-orders/table/${tableId}`, 'GET', {}, true),
    addItem: (groupNo, item) => request(`/group-orders/${groupNo}/items`, 'POST', item, true),
    updateItem: (groupNo, itemId, quantity) => 
      request(`/group-orders/${groupNo}/items/${itemId}`, 'PUT', { quantity }, true),
    removeItem: (groupNo, itemId) => 
      request(`/group-orders/${groupNo}/items/${itemId}`, 'DELETE', {}, true),
    settle: (groupNo, payMethod, splitType = 'unified') =>
      request(`/group-orders/${groupNo}/settle`, 'POST', { payMethod, splitType }, true),
    memberPay: (groupNo) => request(`/group-orders/${groupNo}/member-pay`, 'POST', {}, true),
    leave: (groupNo) => request(`/group-orders/${groupNo}/leave`, 'POST', {}, true),
    cancel: (groupNo) => request(`/group-orders/${groupNo}`, 'DELETE', {}, true)
  },

  order: {
    getOrders: (params = {}) => request('/orders', 'GET', params),
    getById: (id) => request(`/orders/${id}`),
    create: (data) => request('/orders', 'POST', data, true),
    pay: (id, data) => request(`/orders/${id}/pay`, 'POST', data, true),
    addon: (id, data) => request(`/orders/${id}/addon`, 'POST', data, true),
    cancel: (id) => request(`/orders/${id}/cancel`, 'POST')
  },

  dish: {
    getList: (params = {}) => request('/dishes', 'GET', params),
    getById: (id) => request(`/dishes/${id}`)
  },

  table: {
    getList: () => request('/tables'),
    getById: (id) => request(`/tables/${id}`)
  }
};
