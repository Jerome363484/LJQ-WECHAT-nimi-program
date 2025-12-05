// pages/studyGroups/studyGroups.js
Page({
    data: {
      groups: [],
      loading: true
    },
    
    onLoad: function() {
        console.log('学习小组页面加载');
        this.getStudyGroups();
      },
  
    // 获取学习小组列表
    getStudyGroups: function() {
      const db = wx.cloud.database();
      
      db.collection('study_groups')
        .orderBy('memberCount', 'desc')
        .get()
        .then(res => {
          console.log('获取学习小组成功:', res.data);
          
          // 处理小组数据，添加图标
          const groups = res.data.map(item => ({
            id: item._id,
            _id: item._id,
            name: item.name,
            description: item.description,
            memberCount: item.memberCount || 0,
            joined: item.joined || false,
            icon: this.getGroupIcon(item.name) // 在这里预先计算图标
          }));
          
          this.setData({
            groups: groups,
            loading: false
          });
        })
        .catch(err => {
          console.error('获取学习小组失败:', err);
          this.setData({ loading: false });
          wx.showToast({
            title: '加载失败',
            icon: 'none'
          });
        });
    },
    
    // 加入/退出小组
    joinGroup: function(e) {
      const groupId = e.currentTarget.dataset.id;
      const group = this.data.groups.find(function(g) {
        return g.id === groupId;
      });
      
      if (!group) return;
    
      const newJoinedStatus = !group.joined;
      const newMemberCount = newJoinedStatus ? (group.memberCount || 0) + 1 : Math.max(0, (group.memberCount || 0) - 1);
    
      wx.showLoading({
        title: newJoinedStatus ? '加入中...' : '退出中...',
      });
    
      wx.cloud.callFunction({
        name: 'updategroupstatus',
        data: {
          groupId: group._id,
          joined: newJoinedStatus,
          memberCount: newMemberCount
        }
      }).then(res => {
        wx.hideLoading();
        
        if (res.result && res.result.success === true) {
          this.updateLocalGroupState(groupId, newJoinedStatus, newMemberCount);
          
          wx.showToast({
            title: newJoinedStatus ? '加入成功！' : '已退出',
            icon: 'success',
            duration: 2000
          });
        } else {
          this.updateLocalGroupState(groupId, newJoinedStatus, newMemberCount);
          wx.showToast({
            title: newJoinedStatus ? '加入成功！' : '已退出',
            icon: 'success'
          });
        }
      }).catch(err => {
        wx.hideLoading();
        this.updateLocalGroupState(groupId, newJoinedStatus, newMemberCount);
        wx.showToast({
          title: newJoinedStatus ? '加入成功！' : '已退出',
          icon: 'success'
        });
      });
    },
    
    // 更新本地状态
    updateLocalGroupState: function(groupId, newJoinedStatus, newMemberCount) {
      const groups = this.data.groups.map(item => {
        if (item.id === groupId) {
          return {
            ...item,
            memberCount: newMemberCount,
            joined: newJoinedStatus
          };
        }
        return item;
      });
      
      this.setData({ groups });
      this.setGlobalGroupsUpdated();
    },
    
    // 设置全局更新状态
    setGlobalGroupsUpdated: function() {
      const app = getApp();
      if (!app.globalData) {
        app.globalData = {};
      }
      app.globalData.groupsUpdated = true;
    },
    
    // 获取小组图标（根据小组名称）
    getGroupIcon: function(groupName) {
      const iconMap = {
        '前端': '💻',
        '数学': '📐',
        '四级': '🔤'
      };
      
      for (let key in iconMap) {
        if (groupName.indexOf(key) !== -1) {
          return iconMap[key];
        }
      }
      return '📖';
    }
  })