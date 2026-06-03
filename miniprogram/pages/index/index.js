const app = getApp();

Page({
  data: {
    storeInfo: null,
    categories: [],
    currentCategory: '',
    dishes: [],
    filteredDishes: [],
    recommendedDishes: [],
    searchKeyword: '',
    showSearch: false,
    cartCount: 0,
    tableNumber: '',
    isStoreOpen: true
  },

  onLoad(options) {
    if (!app.requireLogin(`/pages/index/index${options.tableId ? `?tableId=${options.tableId}` : ''}`)) {
      return;
    }

    if (options.tableId) {
      this.getTableInfo(options.tableId);
    }
    
    this.loadStoreInfo();
    this.loadCategories();
    this.loadRecommendedDishes();
  },

  onShow() {
    this.setData({
      cartCount: app.getCartCount(),
      tableNumber: app.globalData.tableNumber
    });
  },

  getTableInfo(tableId) {
    wx.request({
      url: `${app.globalData.baseUrl}/tables/${tableId}`,
      method: 'GET',
      success: (res) => {
        if (res.statusCode === 200) {
          app.setTableInfo(res.data._id, res.data.tableNumber);
          this.setData({ tableNumber: res.data.tableNumber });
        }
      }
    });
  },

  loadStoreInfo() {
    wx.request({
      url: `${app.globalData.baseUrl}/store`,
      method: 'GET',
      success: (res) => {
        if (res.statusCode === 200) {
          this.setData({
            storeInfo: res.data,
            isStoreOpen: res.data.status === 'open'
          });
          app.globalData.storeInfo = res.data;
        }
      }
    });
  },

  loadCategories() {
    wx.request({
      url: `${app.globalData.baseUrl}/categories?status=active`,
      method: 'GET',
      success: (res) => {
        if (res.statusCode === 200 && res.data.length > 0) {
          this.setData({
            categories: res.data,
            currentCategory: res.data[0]._id
          });
          this.loadDishes(res.data[0]._id);
        }
      }
    });
  },

  loadDishes(categoryId) {
    wx.request({
      url: `${app.globalData.baseUrl}/dishes?categoryId=${categoryId}&status=on`,
      method: 'GET',
      success: (res) => {
        if (res.statusCode === 200) {
          this.setData({
            dishes: res.data,
            filteredDishes: res.data
          });
        }
      }
    });
  },

  loadRecommendedDishes() {
    wx.request({
      url: `${app.globalData.baseUrl}/dishes?isRecommended=true&status=on`,
      method: 'GET',
      success: (res) => {
        if (res.statusCode === 200) {
          this.setData({ recommendedDishes: res.data });
        }
      }
    });
  },

  switchCategory(e) {
    const categoryId = e.currentTarget.dataset.id;
    this.setData({ currentCategory: categoryId });
    this.loadDishes(categoryId);
  },

  toggleSearch() {
    this.setData({ 
      showSearch: !this.data.showSearch,
      searchKeyword: '',
      filteredDishes: this.data.dishes
    });
  },

  onSearchInput(e) {
    const keyword = e.detail.value;
    this.setData({ searchKeyword: keyword });
    
    if (keyword.trim() === '') {
      this.setData({ filteredDishes: this.data.dishes });
      return;
    }

    wx.request({
      url: `${app.globalData.baseUrl}/dishes?keyword=${encodeURIComponent(keyword)}&status=on`,
      method: 'GET',
      success: (res) => {
        if (res.statusCode === 200) {
          this.setData({ filteredDishes: res.data });
        }
      }
    });
  },

  goToDetail(e) {
    const dishId = e.currentTarget.dataset.id;
    wx.navigateTo({
      url: `/pages/dish-detail/dish-detail?id=${dishId}`
    });
  },

  quickAddToCart(e) {
    if (!this.data.isStoreOpen) {
      wx.showToast({ title: '门店已暂停营业', icon: 'none' });
      return;
    }
    
    const dish = e.currentTarget.dataset.dish;
    if (dish.status === 'sold_out' || dish.stock <= 0) {
      wx.showToast({ title: '该菜品已售罄', icon: 'none' });
      return;
    }
    
    app.addToCart(dish);
    this.setData({ cartCount: app.getCartCount() });
    wx.showToast({ title: '已加入购物车', icon: 'success' });
  },

  goToCart() {
    wx.switchTab({ url: '/pages/cart/cart' });
  },

  refreshData() {
    const currentCategory = this.data.currentCategory;
    
    Promise.all([
      new Promise((resolve) => {
        wx.request({
          url: `${app.globalData.baseUrl}/store`,
          method: 'GET',
          success: (res) => {
            if (res.statusCode === 200) {
              this.setData({
                storeInfo: res.data,
                isStoreOpen: res.data.status === 'open'
              });
              app.globalData.storeInfo = res.data;
            }
            resolve();
          },
          fail: () => resolve()
        });
      }),
      new Promise((resolve) => {
        wx.request({
          url: `${app.globalData.baseUrl}/categories?status=active`,
          method: 'GET',
          success: (res) => {
            if (res.statusCode === 200 && res.data.length > 0) {
              const newCategory = currentCategory || res.data[0]._id;
              this.setData({
                categories: res.data,
                currentCategory: newCategory
              });
              this.loadDishes(newCategory);
            }
            resolve();
          },
          fail: () => resolve()
        });
      }),
      new Promise((resolve) => {
        wx.request({
          url: `${app.globalData.baseUrl}/dishes?isRecommended=true&status=on`,
          method: 'GET',
          success: (res) => {
            if (res.statusCode === 200) {
              this.setData({ recommendedDishes: res.data });
            }
            resolve();
          },
          fail: () => resolve()
        });
      })
    ]).then(() => {
      wx.stopPullDownRefresh();
      wx.showToast({ title: '刷新成功', icon: 'success', duration: 1000 });
    });
  },

  onPullDownRefresh() {
    this.refreshData();
  }
});
