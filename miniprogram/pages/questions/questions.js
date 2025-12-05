// pages/questions/questions.js
Page({
    data: {
      newQuestion: '',
      currentFilter: 'all',
      currentGroup: 'all',
      questions: [],
      loading: true,
      hasMore: true,
      pageSize: 10,
      currentPage: 0,
      studyGroups: [],
      showGroupPicker: false,
      selectedGroupId: 'default',
      selectedGroupName: '默认',
      userJoinedGroups: [],
      availablePublishGroups: [],
      
      // 新增：picker相关数据
      groupPickerRange: [],
      groupPickerValue: 0
    },
  
    onLoad: function() {
      console.log('问答页面加载');
      this.getUserJoinedGroups();
    },
  
    onShow: function() {
      console.log('问答页面显示');
      const app = getApp();
      if (app && app.globalData && app.globalData.groupsUpdated) {
        console.log('检测到小组状态变化，重新加载数据');
        app.globalData.groupsUpdated = false;
        this.getUserJoinedGroups();
      } else {
        this.getUserJoinedGroups();
      }
    },
  
    getUserJoinedGroups: function() {
      const db = wx.cloud.database();
      
      console.log('开始获取用户加入的小组...');
      
      db.collection('study_groups')
        .get()
        .then(res => {
          console.log('✅ 获取到所有小组:', res.data);
          
          const joinedGroups = res.data.filter(item => {
            return item.joined === true;
          }).map(item => ({
            id: item._id,
            name: item.name,
            description: item.description
          }));
          
          console.log('✅ 已加入的小组:', joinedGroups);
          
          this.setData({
            userJoinedGroups: joinedGroups
          });
          
          this.setAvailablePublishGroups();
          this.getStudyGroups();
          this.getQuestions();
        })
        .catch(err => {
          console.error('❌ 获取学习小组失败:', err);
          wx.showToast({
            title: '加载小组失败',
            icon: 'none'
          });
          
          this.setData({ 
            userJoinedGroups: [],
            loading: false 
          });
          this.setAvailablePublishGroups();
        });
    },
  
    setAvailablePublishGroups: function() {
      console.log('设置可用发布小组...');
      
      const availableGroups = [
        { id: 'default', name: '默认', description: '未分类的问题' }
      ];
      
      this.data.userJoinedGroups.forEach(group => {
        availableGroups.push(group);
      });
      
      console.log('✅ 可用发布小组:', availableGroups);
      
      // 设置picker数据
      const pickerRange = availableGroups.map(group => group.name);
      console.log('✅ Picker范围:', pickerRange);
      
      let selectedGroupId = 'default';
      let selectedGroupName = '默认';
      let groupPickerValue = 0;
      
      if (availableGroups.length > 0) {
        selectedGroupId = availableGroups[0].id;
        selectedGroupName = availableGroups[0].name;
        groupPickerValue = 0;
      }
      
      this.setData({
        availablePublishGroups: availableGroups,
        selectedGroupId: selectedGroupId,
        selectedGroupName: selectedGroupName,
        groupPickerRange: pickerRange,
        groupPickerValue: groupPickerValue
      });
      
      console.log('✅ 当前选择的小组:', selectedGroupId, selectedGroupName);
    },
  
    // 新增：picker选择变化事件
    onGroupPickerChange: function(e) {
      console.log('picker选择变化:', e);
      const index = e.detail.value;
      const selectedGroup = this.data.availablePublishGroups[index];
      
      if (selectedGroup) {
        console.log('选择的小组:', selectedGroup);
        this.setData({
          selectedGroupId: selectedGroup.id,
          selectedGroupName: selectedGroup.name,
          groupPickerValue: index
        });
      }
    },
  
    getStudyGroups: function() {
      const db = wx.cloud.database();
      
      db.collection('study_groups')
        .get()
        .then(res => {
          console.log('获取筛选小组数据:', res.data);
          
          const filterGroups = [
            { id: 'all', name: '全部小组', description: '查看所有已加入小组的问题' },
            { id: 'default', name: '默认', description: '未分类的问题' }
          ];
          
          this.data.userJoinedGroups.forEach(group => {
            filterGroups.push(group);
          });
          
          console.log('✅ 筛选小组列表:', filterGroups);
          
          this.setData({
            studyGroups: filterGroups
          });
        })
        .catch(err => {
          console.error('获取学习小组失败:', err);
        });
    },
  
    getQuestions: function() {
      this.setData({ loading: true });
      
      const db = wx.cloud.database();
      const _ = db.command;
      
      let query = db.collection('questions');
      
      if (this.data.currentFilter === 'answered') {
        query = query.where({
          answered: true
        });
      } else if (this.data.currentFilter === 'unanswered') {
        query = query.where({
          answered: false
        });
      }
      
      console.log('当前筛选小组:', this.data.currentGroup);
      console.log('用户加入的小组ID:', this.data.userJoinedGroups.map(g => g.id));
      
      if (this.data.currentGroup !== 'all') {
        if (this.data.currentGroup === 'default') {
          query = query.where(_.or([
            { groupId: _.exists(false) },
            { groupId: _.eq(null) },
            { groupId: _.eq('default') }
          ]));
        } else {
          query = query.where({
            groupId: this.data.currentGroup
          });
        }
      } else {
        const joinedGroupIds = this.data.userJoinedGroups.map(group => group.id);
        console.log('加入的小组ID列表:', joinedGroupIds);
        
        if (joinedGroupIds.length > 0) {
          query = query.where(_.or([
            { groupId: _.in(joinedGroupIds) },
            { groupId: _.exists(false) },
            { groupId: _.eq(null) },
            { groupId: _.eq('default') }
          ]));
        } else {
          query = query.where(_.or([
            { groupId: _.exists(false) },
            { groupId: _.eq(null) },
            { groupId: _.eq('default') }
          ]));
        }
      }
      
      query
        .orderBy('createTime', 'desc')
        .skip(this.data.currentPage * this.data.pageSize)
        .limit(this.data.pageSize)
        .get()
        .then(res => {
          console.log('获取到问题数量:', res.data.length);
          
          const questions = res.data.map(item => {
            return {
              id: item._id,
              content: item.content,
              author: item.author,
              time: this.formatTime(item.createTime),
              group: item.groupName || item.group,
              groupId: item.groupId || 'default',
              answerCount: item.answerCount || 0,
              likeCount: item.likeCount || 0,
              viewed: item.viewed || 0,
              tags: item.tags || [],
              answered: item.answered || false
            };
          });
          
          this.setData({
            questions: this.data.currentPage === 0 ? questions : [...this.data.questions, ...questions],
            loading: false,
            hasMore: res.data.length === this.data.pageSize
          });
        })
        .catch(err => {
          console.error('获取问题列表失败:', err);
          this.setData({ loading: false });
          wx.showToast({
            title: '加载失败',
            icon: 'none'
          });
        });
    },
  
    postQuestion: function() {
      const questionContent = this.data.newQuestion.trim();
      if (!questionContent) {
        wx.showToast({
          title: '请输入问题内容',
          icon: 'none'
        });
        return;
      }

      const selectedGroup = this.data.availablePublishGroups.find(group => 
        group.id === this.data.selectedGroupId
      );

      if (!selectedGroup) {
        wx.showToast({
          title: '请选择发布小组',
          icon: 'none'
        });
        return;
      }
  
      wx.showLoading({
        title: '发布中...',
      });
  
      const db = wx.cloud.database();
      
      const questionData = {
        content: questionContent,
        author: '我',
        group: selectedGroup.name,
        groupName: selectedGroup.name,
        groupId: selectedGroup.id !== 'default' ? selectedGroup.id : null,
        answerCount: 0,
        likeCount: 0,
        viewed: 0,
        tags: [],
        answered: false,
        createTime: new Date(),
        updateTime: new Date()
      };
      
      console.log('发布问题数据:', questionData);
      
      db.collection('questions')
        .add({
          data: questionData
        })
        .then(res => {
          wx.hideLoading();
          wx.showToast({
            title: '发布成功',
            icon: 'success'
          });
  
          this.setData({
            newQuestion: '',
            currentPage: 0
          });
          this.getQuestions();
        })
        .catch(err => {
          wx.hideLoading();
          console.error('发布问题失败:', err);
          wx.showToast({
            title: '发布失败',
            icon: 'none'
          });
        });
    },
  
    formatTime: function(date) {
      if (!date) return '未知时间';
      
      try {
        const now = new Date();
        const target = new Date(date);
        
        if (isNaN(target.getTime())) {
          return String(date);
        }
        
        const diff = now - target;
        
        const minute = 60 * 1000;
        const hour = 60 * minute;
        const day = 24 * hour;
        
        if (diff < minute) {
          return '刚刚';
        } else if (diff < hour) {
          return `${Math.floor(diff / minute)}分钟前`;
        } else if (diff < day) {
          return `${Math.floor(diff / hour)}小时前`;
        } else if (diff < 7 * day) {
          return `${Math.floor(diff / day)}天前`;
        } else {
          return target.toLocaleDateString();
        }
      } catch (error) {
        return '未知时间';
      }
    },
  
    onQuestionInput: function(e) {
      this.setData({
        newQuestion: e.detail.value
      });
    },
  
    changeFilter: function(e) {
      const filter = e.currentTarget.dataset.filter;
      this.setData({
        currentFilter: filter,
        currentPage: 0,
        questions: []
      });
      this.getQuestions();
    },
  
    changeGroupFilter: function(e) {
      const groupId = e.currentTarget.dataset.id;
      console.log('切换到小组:', groupId);
      
      this.setData({
        currentGroup: groupId,
        currentPage: 0,
        questions: []
      });
      this.getQuestions();
    },
  
    likeQuestion: function(e) {
      const questionId = e.currentTarget.dataset.id;
      const question = this.data.questions.find(q => q.id === questionId);
      
      if (!question) return;
  
      const db = wx.cloud.database();
      
      db.collection('questions')
        .doc(questionId)
        .update({
          data: {
            likeCount: (question.likeCount || 0) + 1,
            updateTime: new Date()
          }
        })
        .then(res => {
          const questions = this.data.questions.map(item => {
            if (item.id === questionId) {
              return {
                ...item,
                likeCount: item.likeCount + 1
              };
            }
            return item;
          });
  
          this.setData({ questions });
  
          wx.showToast({
            title: '点赞成功',
            icon: 'success',
            duration: 1000
          });
        })
        .catch(err => {
          console.error('点赞失败:', err);
          wx.showToast({
            title: '点赞失败',
            icon: 'none'
          });
        });
    },
  
    goToQuestionDetail: function(e) {
      const questionId = e.currentTarget.dataset.id;
      const question = this.data.questions.find(q => q.id === questionId);
      
      if (question) {
        wx.navigateTo({
          url: `/pages/questionDetail/questionDetail?id=${questionId}&title=${encodeURIComponent(question.content)}`
        });
      }
    },
    
    refreshGroups: function() {
      console.log('手动刷新小组数据');
      this.getUserJoinedGroups();
      wx.showToast({
        title: '刷新中...',
        icon: 'loading'
      });
    }
  })