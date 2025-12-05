// pages/memoryCurve/memoryCurve.js

// 艾宾浩斯遗忘曲线复习间隔（小时）
const REVIEW_INTERVALS = [1, 24, 72, 168, 336, 720, 1440, 2880];

Page({
  data: {
    // 新项目输入
    newItemContent: '',
    newItemDesc: '',
    
    // 编辑相关
    showEditModal: false,
    editItemId: null,
    editItemContent: '',
    editItemDesc: '',
    
    // 筛选
    currentFilter: 'all',
    
    // 统计数据
    stats: {
      totalItems: 0,
      dueItems: 0,
      masteredItems: 0,
      todayCompleted: 0
    },
    
    // 所有项目
    allItems: [],
    dueItems: [],
    displayItems: [],
    
    // 动画效果
    showAddSuccess: false
  },

  onLoad: function() {
    console.log('记忆曲线页面加载');
    this.loadMemoryData();
  },

  onShow: function() {
    this.updateDisplayData();
  },

  // 加载记忆数据
  loadMemoryData: function() {
    try {
      const memoryData = wx.getStorageSync('memoryData');
      if (memoryData && memoryData.items) {
        this.setData({
          allItems: memoryData.items
        });
        this.updateDisplayData();
      }
    } catch (e) {
      console.error('加载记忆数据失败:', e);
    }
  },

  // 保存记忆数据
  saveMemoryData: function() {
    try {
      const memoryData = {
        items: this.data.allItems,
        lastUpdate: new Date().toISOString()
      };
      wx.setStorageSync('memoryData', memoryData);
    } catch (e) {
      console.error('保存记忆数据失败:', e);
    }
  },

  // 更新显示数据
  updateDisplayData: function() {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const todayStart = new Date(today);
    const todayEnd = new Date(today + 24 * 60 * 60 * 1000);
    
    // 计算待复习项目
    const dueItems = this.data.allItems.filter(item => {
      if (item.status === 'mastered') return false;
      
      const nextReviewTime = new Date(item.nextReview).getTime();
      return nextReviewTime <= today;
    }).map(item => {
      // 计算优先级
      const daysOverdue = Math.floor((today - new Date(item.nextReview).getTime()) / (24 * 60 * 60 * 1000));
      let priority = 'low';
      if (daysOverdue >= 3) priority = 'high';
      else if (daysOverdue >= 1) priority = 'medium';
      
      return {
        ...item,
        priority,
        nextReviewTime: this.formatReviewTime(item.nextReview),
        progressPercent: (item.stage / REVIEW_INTERVALS.length) * 100
      };
    }).sort((a, b) => {
      // 按优先级和复习时间排序
      const priorityOrder = { high: 3, medium: 2, low: 1 };
      return priorityOrder[b.priority] - priorityOrder[a.priority] || 
             new Date(a.nextReview) - new Date(b.nextReview);
    });
    
    // 计算今日完成复习的项目
    const todayCompleted = this.data.allItems.filter(item => {
      if (!item.lastReviewed) return false;
      const lastReviewed = new Date(item.lastReviewed);
      return lastReviewed >= todayStart && lastReviewed < todayEnd;
    }).length;
    
    // 更新统计数据
    const stats = {
      totalItems: this.data.allItems.length,
      dueItems: dueItems.length,
      masteredItems: this.data.allItems.filter(item => item.status === 'mastered').length,
      todayCompleted: todayCompleted
    };
    
    // 更新显示项目
    let displayItems = [];
    switch (this.data.currentFilter) {
      case 'due':
        displayItems = this.data.allItems.filter(item => item.status !== 'mastered');
        break;
      case 'mastered':
        displayItems = this.data.allItems.filter(item => item.status === 'mastered');
        break;
      default:
        displayItems = this.data.allItems;
    }
    
    displayItems = displayItems.map(item => ({
      ...item,
      nextReviewTime: this.formatReviewTime(item.nextReview),
      status: item.status === 'mastered' ? 'mastered' : 
             (new Date(item.nextReview).getTime() <= today ? 'due' : 'normal'),
      progressPercent: (item.stage / REVIEW_INTERVALS.length) * 100,
      stageText: this.getStageText(item.stage)
    }));
    
    this.setData({
      dueItems,
      displayItems,
      stats
    });
  },

  // 获取阶段描述文本
  getStageText: function(stage) {
    const stageTexts = [
      '初次学习', '第一次复习', '第二次复习', '第三次复习', 
      '第四次复习', '第五次复习', '第六次复习', '已掌握'
    ];
    return stageTexts[stage - 1] || `第${stage}次复习`;
  },

  // 格式化复习时间显示
  formatReviewTime: function(dateString) {
    const date = new Date(dateString);
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const tomorrow = new Date(today.getTime() + 24 * 60 * 60 * 1000);
    const dayAfterTomorrow = new Date(today.getTime() + 2 * 24 * 60 * 60 * 1000);
    
    if (date.getTime() <= today.getTime()) {
      return '今天';
    } else if (date.getTime() <= tomorrow.getTime()) {
      return '明天';
    } else if (date.getTime() <= dayAfterTomorrow.getTime()) {
      return '后天';
    } else {
      const diffDays = Math.ceil((date.getTime() - today.getTime()) / (24 * 60 * 60 * 1000));
      return `${diffDays}天后`;
    }
  },

  // 输入事件
  onContentInput: function(e) {
    this.setData({
      newItemContent: e.detail.value
    });
  },

  onDescInput: function(e) {
    this.setData({
      newItemDesc: e.detail.value
    });
  },

  // 添加记忆项目
  addMemoryItem: function() {
    const content = this.data.newItemContent.trim();
    if (!content) {
      wx.showToast({
        title: '请输入记忆内容',
        icon: 'none'
      });
      return;
    }
    
    const now = new Date();
    const nextReview = new Date(now.getTime() + REVIEW_INTERVALS[0] * 60 * 60 * 1000);
    
    const newItem = {
      id: Date.now(),
      content: content,
      desc: this.data.newItemDesc.trim(),
      stage: 1,
      status: 'learning',
      nextReview: nextReview.toISOString(),
      createdAt: now.toISOString(),
      lastReviewed: null
    };
    
    const allItems = [newItem, ...this.data.allItems];
    
    this.setData({
      allItems,
      newItemContent: '',
      newItemDesc: '',
      showAddSuccess: true
    });
    
    // 显示添加成功动画
    setTimeout(() => {
      this.setData({ showAddSuccess: false });
    }, 2000);
    
    this.saveMemoryData();
    this.updateDisplayData();
    
    wx.showToast({
      title: '添加成功',
      icon: 'success'
    });
  },

  // 标记为记住
  markAsRemembered: function(e) {
    const itemId = parseInt(e.currentTarget.dataset.id);
    this.updateItemStage(itemId, true);
  },

  // 标记为忘记
  markAsForgotten: function(e) {
    const itemId = parseInt(e.currentTarget.dataset.id);
    this.updateItemStage(itemId, false);
  },

  // 更新项目阶段
  updateItemStage: function(itemId, remembered) {
    const allItems = this.data.allItems.map(item => {
      if (item.id === itemId) {
        let newStage = remembered ? item.stage + 1 : Math.max(1, item.stage - 1);
        
        if (newStage > REVIEW_INTERVALS.length) {
          // 完成所有复习阶段，标记为已掌握
          return {
            ...item,
            stage: REVIEW_INTERVALS.length,
            status: 'mastered',
            lastReviewed: new Date().toISOString()
          };
        } else {
          // 计算下一次复习时间
          const nextReview = new Date();
          nextReview.setHours(nextReview.getHours() + REVIEW_INTERVALS[newStage - 1]);
          
          return {
            ...item,
            stage: newStage,
            status: 'learning',
            nextReview: nextReview.toISOString(),
            lastReviewed: new Date().toISOString()
          };
        }
      }
      return item;
    });
    
    this.setData({ allItems });
    this.saveMemoryData();
    this.updateDisplayData();
    
    // 震动反馈
    wx.vibrateShort();
    
    wx.showToast({
      title: remembered ? '复习完成！' : '已记录遗忘',
      icon: 'success'
    });
  },

  // 筛选切换
  changeFilter: function(e) {
    const filter = e.currentTarget.dataset.filter;
    this.setData({
      currentFilter: filter
    });
    this.updateDisplayData();
  },

  // 编辑项目
  editItem: function(e) {
    const itemId = parseInt(e.currentTarget.dataset.id);
    const item = this.data.allItems.find(item => item.id === itemId);
    
    if (item) {
      this.setData({
        showEditModal: true,
        editItemId: itemId,
        editItemContent: item.content,
        editItemDesc: item.desc || ''
      });
    }
  },

  // 删除项目
  deleteItem: function(e) {
    const itemId = parseInt(e.currentTarget.dataset.id);
    const item = this.data.allItems.find(item => item.id === itemId);
    
    wx.showModal({
      title: '确认删除',
      content: `确定要删除"${item.content}"吗？`,
      success: (res) => {
        if (res.confirm) {
          const allItems = this.data.allItems.filter(item => item.id !== itemId);
          this.setData({ allItems });
          this.saveMemoryData();
          this.updateDisplayData();
          
          wx.showToast({
            title: '删除成功',
            icon: 'success'
          });
        }
      }
    });
  },

  // 一键复习完成
  quickReviewAll: function() {
    if (this.data.dueItems.length === 0) {
      wx.showToast({
        title: '没有待复习项目',
        icon: 'none'
      });
      return;
    }
    
    wx.showModal({
      title: '一键复习',
      content: `确定要将${this.data.dueItems.length}个待复习项目全部标记为"记住了"吗？`,
      success: (res) => {
        if (res.confirm) {
          const allItems = this.data.allItems.map(item => {
            const dueItem = this.data.dueItems.find(due => due.id === item.id);
            if (dueItem) {
              let newStage = item.stage + 1;
              if (newStage > REVIEW_INTERVALS.length) {
                return {
                  ...item,
                  stage: REVIEW_INTERVALS.length,
                  status: 'mastered',
                  lastReviewed: new Date().toISOString()
                };
              } else {
                const nextReview = new Date();
                nextReview.setHours(nextReview.getHours() + REVIEW_INTERVALS[newStage - 1]);
                return {
                  ...item,
                  stage: newStage,
                  nextReview: nextReview.toISOString(),
                  lastReviewed: new Date().toISOString()
                };
              }
            }
            return item;
          });
          
          this.setData({ allItems });
          this.saveMemoryData();
          this.updateDisplayData();
          
          wx.showToast({
            title: `已完成${this.data.dueItems.length}个复习`,
            icon: 'success'
          });
        }
      }
    });
  },

  // 编辑模态框相关
  onEditContentInput: function(e) {
    this.setData({
      editItemContent: e.detail.value
    });
  },

  onEditDescInput: function(e) {
    this.setData({
      editItemDesc: e.detail.value
    });
  },

  hideEditModal: function() {
    this.setData({
      showEditModal: false,
      editItemId: null,
      editItemContent: '',
      editItemDesc: ''
    });
  },

  confirmEdit: function() {
    const content = this.data.editItemContent.trim();
    if (!content) {
      wx.showToast({
        title: '请输入记忆内容',
        icon: 'none'
      });
      return;
    }
    
    const allItems = this.data.allItems.map(item => {
      if (item.id === this.data.editItemId) {
        return {
          ...item,
          content: content,
          desc: this.data.editItemDesc.trim()
        };
      }
      return item;
    });
    
    this.setData({ allItems });
    this.saveMemoryData();
    this.updateDisplayData();
    this.hideEditModal();
    
    wx.showToast({
      title: '修改成功',
      icon: 'success'
    });
  }
})