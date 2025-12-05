// pages/questionDetail/questionDetail.js
Page({
    data: {
      questionId: null,
      questionDetail: {},
      answers: [],
      newAnswer: '',
      showInput: false
    },
  
    onLoad: function(options) {
      const questionId = options.id;
      const questionTitle = decodeURIComponent(options.title || '');
      
      this.setData({
        questionId: questionId
      });
  
      this.getQuestionDetail(questionId);
      this.getAnswers(questionId);
  
      wx.setNavigationBarTitle({
        title: '问题详情'
      });
    },
  
    // 获取问题详情
    getQuestionDetail: function(questionId) {
      const db = wx.cloud.database();
      
      db.collection('questions')
        .doc(questionId)
        .get()
        .then(res => {
          const question = res.data;
          this.setData({
            questionDetail: {
              id: question._id,
              content: question.content,
              author: question.author,
              time: this.formatTime(question.createTime),
              group: question.groupName || question.group,
              answerCount: question.answerCount || 0,
              likeCount: question.likeCount || 0
            }
          });
          
          this.updateViewCount(questionId, question.viewed || 0);
        })
        .catch(err => {
          console.error('获取问题详情失败:', err);
          wx.showToast({
            title: '加载问题失败',
            icon: 'none'
          });
        });
    },
  
    // 获取回答列表
    getAnswers: function(questionId) {
      const db = wx.cloud.database();
      
      db.collection('answers')
        .where({
          questionId: questionId
        })
        .orderBy('createTime', 'desc')
        .get()
        .then(res => {
          const answers = res.data.map(item => ({
            id: item._id,
            author: item.author,
            title: item.title || '学习者',
            time: this.formatTime(item.createTime),
            content: item.content,
            likes: item.likes || 0
          }));
          
          this.setData({
            answers: answers
          });
        })
        .catch(err => {
          console.error('获取回答列表失败:', err);
          this.setData({
            answers: []
          });
        });
    },
  
    // 更新浏览数
    updateViewCount: function(questionId, currentViewed) {
      const db = wx.cloud.database();
      
      db.collection('questions')
        .doc(questionId)
        .update({
          data: {
            viewed: (currentViewed || 0) + 1
          }
        })
        .catch(err => {
          console.error('更新浏览数失败:', err);
        });
    },
  
    // 显示输入框
    showAnswerInput: function() {
      this.setData({
        showInput: true
      });
    },
  
    // 隐藏输入框
    hideAnswerInput: function() {
      this.setData({
        showInput: false,
        newAnswer: ''
      });
    },
  
    onAnswerInput: function(e) {
      this.setData({
        newAnswer: e.detail.value
      });
    },
  
    // 提交回答
    submitAnswer: function() {
      const answerContent = this.data.newAnswer.trim();
      if (!answerContent) {
        wx.showToast({
          title: '请输入回答内容',
          icon: 'none'
        });
        return;
      }
  
      wx.showLoading({
        title: '提交中...',
      });
  
      const db = wx.cloud.database();
      
      db.collection('answers')
        .add({
          data: {
            questionId: this.data.questionId,
            content: answerContent,
            author: '我',
            title: '学习者',
            likes: 0,
            createTime: new Date()
          }
        })
        .then(res => {
          return db.collection('questions')
            .doc(this.data.questionId)
            .update({
              data: {
                answerCount: (this.data.questionDetail.answerCount || 0) + 1,
                answered: true,
                updateTime: new Date()
              }
            });
        })
        .then(res => {
          wx.hideLoading();
          wx.showToast({
            title: '回答成功',
            icon: 'success',
            duration: 1500
          });
  
          this.getQuestionDetail(this.data.questionId);
          this.getAnswers(this.data.questionId);
          
          this.setData({
            newAnswer: '',
            showInput: false
          });
  
          setTimeout(() => {
            wx.pageScrollTo({
              scrollTop: 99999,
              duration: 300
            });
          }, 500);
        })
        .catch(err => {
          wx.hideLoading();
          console.error('提交回答失败:', err);
          wx.showToast({
            title: '回答失败',
            icon: 'none'
          });
        });
    },
  
    // 点赞回答
    likeAnswer: function(e) {
      const answerId = e.currentTarget.dataset.id;
      const answer = this.data.answers.find(a => a.id === answerId);
      
      if (!answer) return;
  
      const db = wx.cloud.database();
      
      db.collection('answers')
        .doc(answerId)
        .update({
          data: {
            likes: (answer.likes || 0) + 1
          }
        })
        .then(res => {
          const answers = this.data.answers.map(item => {
            if (item.id === answerId) {
              return {
                ...item,
                likes: item.likes + 1
              };
            }
            return item;
          });
  
          this.setData({ answers });
  
          wx.showToast({
            title: '感谢点赞',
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
  
    // 时间格式化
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
    }
  })