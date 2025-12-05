// pages/profile/profile.js
Page({
    data: {
      userInfo: {
        nickname: '学习者',
        level: 'bronze',
        levelName: '青铜'
      },
      studyStats: {
        learningDays: 15,
        questionsAsked: 8,
        answersGiven: 12,
        groupsJoined: 3,
        completedTasks: 45,
        currentStreak: 7,
        achievementRate: 75
      },
      quickActions: [
        { icon: 'icon-tomato', text: '番茄钟', url: '/pages/pomodoro/pomodoro' },
        { icon: 'icon-memory', text: '记忆曲线', url: '/pages/memoryCurve/memoryCurve' },
        { icon: 'icon-task', text: '学习任务', url: '/pages/tasks/tasks' },
        { icon: 'icon-group', text: '学习小组', url: '/pages/groups/groups' }
      ]
    },
  
    onLoad: function() {
      console.log('个人中心页面加载');
      this.getUserInfo();
      this.updateStudyStats();
    },
  
    onShow: function() {
      this.updateStudyStats();
    },
  
    onPullDownRefresh: function() {
      console.log('下拉刷新');
      this.updateStudyStats();
      
      setTimeout(() => {
        wx.stopPullDownRefresh();
        wx.showToast({
          title: '更新完成',
          icon: 'success',
          duration: 1500
        });
      }, 1000);
    },
  
    // 获取用户信息
    getUserInfo: function() {
      const userInfo = wx.getStorageSync('userInfo');
      if (userInfo) {
        this.setData({
          userInfo: userInfo
        });
      } else {
        // 默认用户信息
        const defaultUserInfo = {
          nickname: '学习者',
          level: 'bronze',
          levelName: '青铜'
        };
        wx.setStorageSync('userInfo', defaultUserInfo);
        this.setData({
          userInfo: defaultUserInfo
        });
      }
    },
  
    // 更新学习统计数据
    updateStudyStats: function() {
      // 从本地存储获取最新的统计数据
      let studyStats = wx.getStorageSync('studyStats');
      
      if (!studyStats) {
        // 初始化统计数据
        studyStats = {
          learningDays: 15,
          questionsAsked: 8,
          answersGiven: 12,
          groupsJoined: 3,
          completedTasks: 45,
          currentStreak: 7,
          achievementRate: 75
        };
        wx.setStorageSync('studyStats', studyStats);
      }
  
      // 从番茄钟数据更新
      const pomodoroData = wx.getStorageSync('pomodoroData');
      if (pomodoroData && pomodoroData.todayStats) {
        const todayCompleted = pomodoroData.todayStats.completedPomodoros || 0;
        studyStats.completedTasks += todayCompleted;
        
        // 更新连续学习天数
        if (todayCompleted > 0) {
          studyStats.currentStreak = this.calculateLearningStreak();
        }
      }
  
      // 从记忆曲线数据更新
      const memoryData = wx.getStorageSync('memoryData');
      if (memoryData && memoryData.items) {
        const today = new Date();
        const todayCompleted = memoryData.items.filter(item => {
          if (!item.lastReviewed) return false;
          const lastReviewed = new Date(item.lastReviewed);
          return lastReviewed.toDateString() === today.toDateString();
        }).length;
        studyStats.completedTasks += todayCompleted;
      }
  
      // 计算成就率
      studyStats.achievementRate = this.calculateAchievementRate(studyStats);
  
      this.setData({
        studyStats: studyStats
      });
  
      wx.setStorageSync('studyStats', studyStats);
      
      console.log('学习统计更新完成');
    },
  
    // 计算连续学习天数
    calculateLearningStreak: function() {
      const studyRecords = wx.getStorageSync('studyRecords') || [];
      const today = new Date();
      let streak = 0;
      
      // 检查最近30天的学习记录
      for (let i = 0; i < 30; i++) {
        const checkDate = new Date(today);
        checkDate.setDate(today.getDate() - i);
        const dateStr = checkDate.toISOString().split('T')[0];
        
        const hasStudy = studyRecords.some(record => 
          record.date === dateStr && record.studyTime > 0
        );
        
        if (hasStudy) {
          streak++;
        } else if (i === 0) {
          // 今天没有学习，不打断连续记录
          continue;
        } else {
          break;
        }
      }
      
      return streak || this.data.studyStats.currentStreak;
    },
  
    // 计算成就率
    calculateAchievementRate: function(studyStats) {
      const totalPossible = studyStats.learningDays * 5; // 假设每天最多5个任务
      const actualCompleted = studyStats.completedTasks;
      
      if (totalPossible === 0) return 0;
      
      const rate = Math.min(100, Math.round((actualCompleted / totalPossible) * 100));
      return rate;
    },
  
    // 跳转到功能页面
    goToPage: function(e) {
      const url = e.currentTarget.dataset.url;
      if (url) {
        // 检查页面是否存在，如果不存在则提示
        if (url.includes('tasks') || url.includes('groups')) {
          wx.showModal({
            title: '功能开发中',
            content: '该功能正在紧张开发中，敬请期待！',
            showCancel: false,
            confirmText: '知道了'
          });
        } else {
          wx.navigateTo({
            url: url
          });
        }
      }
    },
  
    // 编辑个人信息
    editProfile: function() {
      wx.showModal({
        title: '编辑资料',
        content: '个人资料编辑功能正在开发中...',
        editable: true,
        placeholderText: '请输入新的昵称',
        success: (res) => {
          if (res.confirm && res.content) {
            const newUserInfo = {
              ...this.data.userInfo,
              nickname: res.content
            };
            
            this.setData({
              userInfo: newUserInfo
            });
            
            wx.setStorageSync('userInfo', newUserInfo);
            
            wx.showToast({
              title: '昵称修改成功',
              icon: 'success'
            });
          }
        }
      });
    },
  
    // 显示设置
    showSettings: function() {
      wx.showActionSheet({
        itemList: ['通知设置', '数据备份', '关于我们', '使用帮助'],
        success: (res) => {
          const index = res.tapIndex;
          const actions = [
            () => this.showNotificationSettings(),
            () => this.backupData(),
            () => this.showAbout(),
            () => this.showHelp()
          ];
          if (actions[index]) {
            actions[index]();
          }
        },
        fail: (err) => {
          console.log('操作取消', err);
        }
      });
    },
  
    // 通知设置
    showNotificationSettings: function() {
      wx.showModal({
        title: '通知设置',
        content: '学习提醒和通知设置功能正在开发中...',
        showCancel: false
      });
    },
  
    // 数据备份
    backupData: function() {
      wx.showModal({
        title: '数据备份',
        content: '是否备份当前学习数据到云端？',
        success: (res) => {
          if (res.confirm) {
            // 模拟备份过程
            wx.showLoading({
              title: '备份中...',
            });
            
            setTimeout(() => {
              wx.hideLoading();
              wx.showToast({
                title: '备份成功',
                icon: 'success'
              });
            }, 1500);
          }
        }
      });
    },
  
    // 关于我们
    showAbout: function() {
      wx.showModal({
        title: '关于我们',
        content: '这是一个专注学习效率的小程序，帮助您更好地管理学习时间和进度。\n\n版本: 1.0.0\n开发者: 学习助手团队',
        showCancel: false,
        confirmText: '知道了'
      });
    },
  
    // 使用帮助
    showHelp: function() {
      wx.showModal({
        title: '使用帮助',
        content: '📚 番茄钟：专注学习25分钟，休息5分钟\n🧠 记忆曲线：根据艾宾浩斯遗忘曲线安排复习\n📊 学习统计：记录您的学习进度和成就',
        showCancel: false,
        confirmText: '明白了'
      });
    },
  
    // 更新学习记录（在其他页面调用）
    updateStudyRecord: function(studyTime, type) {
      const today = new Date().toISOString().split('T')[0];
      let studyRecords = wx.getStorageSync('studyRecords') || [];
      
      // 查找今天的记录
      let todayRecord = studyRecords.find(record => record.date === today);
      
      if (todayRecord) {
        todayRecord.studyTime += studyTime;
        todayRecord[type] = (todayRecord[type] || 0) + 1;
      } else {
        todayRecord = {
          date: today,
          studyTime: studyTime,
          [type]: 1
        };
        studyRecords.push(todayRecord);
      }
      
      wx.setStorageSync('studyRecords', studyRecords);
      
      // 更新统计
      this.updateStudyStats();
    }
  })