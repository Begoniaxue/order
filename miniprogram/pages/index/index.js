const app = getApp();
const api = require('../../utils/api.js');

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
    isStoreOpen: true,
    isMemberLoggedIn: false,
    isGroupOrder: false,
    groupNo: '',
    isAddonMode: false,
    addonOrderId: '',
    showAddWithRemark: false,
    currentAddDish: null,
    remarkInput: '',
    quantity: 1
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
    if (!app.requireLogin('/pages/index/index')) {
      return;
    }

    this.setData({
      cartCount: app.getCartCount(),
      tableNumber: app.globalData.tableNumber,
      isMemberLoggedIn: app.isMemberLoggedIn(),
      isGroupOrder: !!app.globalData.groupNo,
      groupNo: app.globalData.groupNo || '',
      isAddonMode: !!app.globalData.isAddonMode,
      addonOrderId: app.globalData.addonOrderId || ''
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

  addWithRemark(e) {
    if (!this.data.isStoreOpen) {
      wx.showToast({ title: '门店已暂停营业', icon: 'none' });
      return;
    }
    
    const dish = e.currentTarget.dataset.dish;
    if (dish.status === 'sold_out' || dish.stock <= 0) {
      wx.showToast({ title: '该菜品已售罄', icon: 'none' });
      return;
    }

    this.setData({
      showAddWithRemark: true,
      currentAddDish: dish,
      remarkInput: '',
      quantity: 1
    });
  },

  hideAddModal() {
    this.setData({
      showAddWithRemark: false,
      currentAddDish: null,
      remarkInput: '',
      quantity: 1
    });
  },

  onRemarkInput(e) {
    const value = e.detail && e.detail.value !== undefined ? e.detail.value : e.currentTarget.dataset.value;
    this.setData({ remarkInput: value });
  },

  decreaseQuantity() {
    if (this.data.quantity > 1) {
      this.setData({ quantity: this.data.quantity - 1 });
    }
  },

  increaseQuantity() {
    const dish = this.data.currentAddDish;
    if (this.data.quantity < dish.stock) {
      this.setData({ quantity: this.data.quantity + 1 });
    } else {
      wx.showToast({ title: '库存不足', icon: 'none' });
    }
  },

  confirmAdd() {
    const dish = this.data.currentAddDish;
    if (!dish) return;

    const remark = this.data.remarkInput.trim();
    
    if (this.data.isGroupOrder) {
      this.addToGroupOrder(dish, remark);
    } else {
      app.addToCart(dish, null, this.data.quantity, remark);
      this.setData({ cartCount: app.getCartCount() });
      wx.showToast({ title: '已加入购物车', icon: 'success' });
    }

    this.hideAddModal();
  },

  async addToGroupOrder(dish, remark) {
    wx.showLoading({ title: '添加中...' });
    try {
      await api.groupOrder.addItem(this.data.groupNo, {
        dishId: dish._id,
        dishName: dish.name,
        dishImage: dish.image,
        specName: '默认',
        price: app.isMemberLoggedIn() && dish.memberPrice ? dish.memberPrice : dish.price,
        quantity: this.data.quantity,
        remark: remark
      });
      
      wx.hideLoading();
      wx.showToast({ title: '已加入拼单', icon: 'success' });
    } catch (err) {
      wx.hideLoading();
      console.error('加入拼单失败:', err);
      wx.showToast({ title: '添加失败，请重试', icon: 'none' });
    }
  },

  goToCart() {
    wx.switchTab({ url: '/pages/cart/cart' });
  },

  goToGroupOrder() {
    if (this.data.groupNo) {
      wx.navigateTo({
        url: `/pages/group-order/group-order?groupNo=${this.data.groupNo}`
      });
    }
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
