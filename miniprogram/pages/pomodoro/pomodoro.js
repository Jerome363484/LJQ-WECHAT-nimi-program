// pages/pomodoro/pomodoro.js
Page({
    data: {
      // 计时器状态
      isRunning: false,
      isWorkTime: true,
      currentTime: 25 * 60,
      workTime: 25,
      breakTime: 5,
      currentCycle: 1,
      totalCycles: 4,
      
      // 显示相关
      displayTime: '25:00',
      timerStatus: '准备开始',
      
      // 统计信息
      todayStats: {
        completedPomodoros: 0,
        totalFocusTime: 0,
        currentStreak: 3
      },
      
      // 计时器引用
      timer: null,
      
      // Canvas相关
      canvasContext: null,
      canvasReady: false,
      canvasWidth: 300,
      canvasHeight: 300,
      currentProgress: 0 // 当前动画进度
    },
  
    onLoad: function() {
      console.log('番茄钟页面加载');
      this.loadStudyData();
      this.updateDisplayTime();
    },
  
    onReady: function() {
      this.initCanvas();
    },
  
    onShow: function() {
      if (!this.data.canvasReady) {
        setTimeout(() => {
          this.initCanvas();
        }, 100);
      }
    },
  
    onUnload: function() {
      if (this.data.timer) {
        clearInterval(this.data.timer);
      }
      this.saveStudyData();
    },
  
    onHide: function() {
      if (this.data.isRunning) {
        this.pauseTimer();
      }
      this.saveStudyData();
    },
  
    // 初始化Canvas
    initCanvas: function() {
      return new Promise((resolve, reject) => {
        try {
          const ctx = wx.createCanvasContext('progressCanvas', this);
          
          this.setData({
            canvasContext: ctx,
            canvasReady: true
          });
          
          this.drawProgress(0); // 初始绘制：剩余时间满彩色
          console.log('Canvas初始化成功');
          resolve();
        } catch (error) {
          console.error('Canvas初始化失败:', error);
          setTimeout(() => {
            this.initCanvas();
          }, 500);
          reject(error);
        }
      });
    },
  
    // 绘制进度条 - 修正颜色逻辑
    drawProgress: function(targetProgress) {
      if (!this.data.canvasContext) return;
      
      // 平滑动画效果
      const currentProgress = this.data.currentProgress || 0;
      const diff = targetProgress - currentProgress;
      
      if (Math.abs(diff) < 0.01) {
        // 直接绘制目标进度
        this.data.currentProgress = targetProgress;
        this._drawProgressInternal(targetProgress);
      } else {
        // 缓动动画
        this.data.currentProgress = currentProgress + diff * 0.3;
        this._drawProgressInternal(this.data.currentProgress);
        
        // 继续动画
        setTimeout(() => {
          this.drawProgress(targetProgress);
        }, 50);
      }
    },
  
    // 实际绘制方法 - 修正颜色逻辑：剩余时间彩色，已过时间灰色
    _drawProgressInternal: function(progress) {
      const ctx = this.data.canvasContext;
      const { canvasWidth, canvasHeight } = this.data;
      const centerX = canvasWidth / 2;
      const centerY = canvasHeight / 2;
      const radius = 120;
      const lineWidth = 12;
      const isWorkTime = this.data.isWorkTime;
      
      // 清除画布
      ctx.clearRect(0, 0, canvasWidth, canvasHeight);
      
      // 修正的颜色逻辑：
      // progress 是已过时间占总时间的比例（0-1）
      const elapsedProgress = progress; // 已过进度
      const remainingProgress = 1 - progress; // 剩余进度
      
      // 1. 先绘制已过时间（灰色部分）
      if (elapsedProgress > 0) {
        const startAngle = -0.5 * Math.PI; // 从12点方向开始
        const endAngle = startAngle + (2 * Math.PI * elapsedProgress);
        
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius, startAngle, endAngle);
        ctx.setStrokeStyle('rgba(255, 255, 255, 0.2)'); // 已过时间：灰色
        ctx.setLineWidth(lineWidth);
        ctx.setLineCap('round');
        ctx.stroke();
      }
      
      // 2. 再绘制剩余时间（彩色部分）
      if (remainingProgress > 0) {
        const startAngle = -0.5 * Math.PI + (2 * Math.PI * elapsedProgress);
        const endAngle = startAngle + (2 * Math.PI * remainingProgress);
        
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius, startAngle, endAngle);
        ctx.setStrokeStyle(isWorkTime ? '#FF6B6B' : '#4ECDC4'); // 剩余时间：彩色
        ctx.setLineWidth(lineWidth);
        ctx.setLineCap('round');
        ctx.stroke();
      }
      
      // 添加内圈装饰
      ctx.beginPath();
      ctx.arc(centerX, centerY, radius - lineWidth - 8, 0, 2 * Math.PI);
      ctx.setStrokeStyle('rgba(255, 255, 255, 0.1)');
      ctx.setLineWidth(1);
      ctx.stroke();
      
      // 添加中心点
      ctx.beginPath();
      ctx.arc(centerX, centerY, 3, 0, 2 * Math.PI);
      ctx.setFillStyle('rgba(255, 255, 255, 0.5)');
      ctx.fill();
      
      ctx.draw(true);
    },
  
    // 更新显示时间和进度
    updateDisplayTime: function() {
      const minutes = Math.floor(this.data.currentTime / 60);
      const seconds = this.data.currentTime % 60;
      
      this.setData({
        displayTime: `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`
      });
      
      // 计算进度：已过时间占总时间的比例
      const totalTime = this.data.isWorkTime ? this.data.workTime * 60 : this.data.breakTime * 60;
      const progress = Math.max(0, Math.min(1, (totalTime - this.data.currentTime) / totalTime));
      
      this.drawProgress(progress);
    },
  
    // 开始计时
    startTimer: function() {
      if (this.data.isRunning) return;
      
      const status = this.data.isWorkTime ? 
        `专注中 • 还剩 ${this.data.workTime} 分钟` : 
        `休息中 • 还剩 ${this.data.breakTime} 分钟`;
      
      this.setData({
        isRunning: true,
        timerStatus: status
      });
      
      this.data.timer = setInterval(() => {
        let currentTime = this.data.currentTime - 1;
        
        if (currentTime <= 0) {
          this.completePhase();
          return;
        }
        
        this.setData({ currentTime });
        this.updateDisplayTime();
      }, 1000);
    },
  
    // 暂停计时
    pauseTimer: function() {
      if (!this.data.isRunning) return;
      
      clearInterval(this.data.timer);
      this.setData({
        isRunning: false,
        timerStatus: '已暂停'
      });
    },
  
    // 重置计时
    resetTimer: function() {
      if (this.data.timer) {
        clearInterval(this.data.timer);
      }
      
      const resetTime = this.data.isWorkTime ? this.data.workTime * 60 : this.data.breakTime * 60;
      this.setData({
        isRunning: false,
        currentTime: resetTime,
        timerStatus: '准备开始',
        currentProgress: 0
      });
      this.updateDisplayTime();
    },
  
    // 跳过当前阶段
    skipPhase: function() {
      this.completePhase();
    },
  
    // 完成当前阶段 - 在专注结束和休息结束时都震动
    completePhase: function() {
      clearInterval(this.data.timer);
      
      if (this.data.isWorkTime) {
        // 完成一个番茄钟
        const newStats = {
          completedPomodoros: this.data.todayStats.completedPomodoros + 1,
          totalFocusTime: this.data.todayStats.totalFocusTime + this.data.workTime,
          currentStreak: this.data.todayStats.currentStreak
        };
        
        this.setData({
          todayStats: newStats
        });
        
        // 显示完成提示并震动
        wx.showToast({
          title: `完成第 ${this.data.currentCycle} 个番茄钟！`,
          icon: 'success',
          duration: 2000
        });
        
        // 番茄钟完成时震动
        wx.vibrateShort();
        
        // 切换到休息时间
        this.setData({
          isWorkTime: false,
          currentTime: this.data.breakTime * 60,
          timerStatus: '休息时间开始'
        });
        
        wx.showToast({
          title: '休息时间到！',
          icon: 'none',
          duration: 1500
        });
        
      } else {
        // 休息时间结束
        
        // 休息结束时震动
        wx.vibrateShort();
        
        if (this.data.currentCycle >= this.data.totalCycles) {
          // 所有番茄钟完成
          wx.showModal({
            title: '恭喜！🎉',
            content: `你已完成 ${this.data.totalCycles} 个番茄钟的学习\n总计专注时间: ${this.data.todayStats.totalFocusTime} 分钟`,
            showCancel: false,
            confirmText: '太棒了'
          });
          
          this.setData({
            isWorkTime: true,
            currentTime: this.data.workTime * 60,
            currentCycle: 1,
            timerStatus: '所有番茄钟已完成'
          });
        } else {
          // 开始下一个番茄钟
          this.setData({
            isWorkTime: true,
            currentTime: this.data.workTime * 60,
            currentCycle: this.data.currentCycle + 1,
            timerStatus: '准备开始下一个番茄钟'
          });
          
          wx.showToast({
            title: `开始第 ${this.data.currentCycle} 个番茄钟`,
            icon: 'none',
            duration: 1500
          });
        }
      }
      
      this.setData({ isRunning: false });
      this.updateDisplayTime();
      this.saveStudyData();
    },
  
    // 调整专注时间
    increaseWorkTime: function() {
      if (this.data.workTime >= 60) return;
      const newWorkTime = this.data.workTime + 5;
      this.setData({ workTime: newWorkTime });
      if (!this.data.isRunning && this.data.isWorkTime) {
        this.setData({ 
          currentTime: newWorkTime * 60
        });
        this.updateDisplayTime();
      }
    },
  
    decreaseWorkTime: function() {
      if (this.data.workTime <= 5) return;
      const newWorkTime = this.data.workTime - 5;
      this.setData({ workTime: newWorkTime });
      if (!this.data.isRunning && this.data.isWorkTime) {
        this.setData({ 
          currentTime: newWorkTime * 60
        });
        this.updateDisplayTime();
      }
    },
  
    // 调整休息时间
    increaseBreakTime: function() {
      if (this.data.breakTime >= 30) return;
      const newBreakTime = this.data.breakTime + 1;
      this.setData({ breakTime: newBreakTime });
      if (!this.data.isRunning && !this.data.isWorkTime) {
        this.setData({ 
          currentTime: newBreakTime * 60
        });
        this.updateDisplayTime();
      }
    },
  
    decreaseBreakTime: function() {
      if (this.data.breakTime <= 1) return;
      const newBreakTime = this.data.breakTime - 1;
      this.setData({ breakTime: newBreakTime });
      if (!this.data.isRunning && !this.data.isWorkTime) {
        this.setData({ 
          currentTime: newBreakTime * 60
        });
        this.updateDisplayTime();
      }
    },
  
    // 调整番茄数量
    increaseCycles: function() {
      if (this.data.totalCycles >= 8) return;
      this.setData({ totalCycles: this.data.totalCycles + 1 });
    },
  
    decreaseCycles: function() {
      if (this.data.totalCycles <= 1) return;
      this.setData({ totalCycles: this.data.totalCycles - 1 });
    },
  
    // 保存学习数据到本地
    saveStudyData: function() {
      try {
        const studyData = {
          todayStats: this.data.todayStats,
          lastUpdate: new Date().toISOString()
        };
        wx.setStorageSync('pomodoroData', studyData);
      } catch (e) {
        console.error('保存学习数据失败:', e);
      }
    },
  
    // 加载学习数据
    loadStudyData: function() {
      try {
        const studyData = wx.getStorageSync('pomodoroData');
        if (studyData) {
          const lastUpdate = new Date(studyData.lastUpdate);
          const today = new Date();
          if (lastUpdate.toDateString() === today.toDateString()) {
            this.setData({
              todayStats: studyData.todayStats
            });
          } else {
            this.setData({
              todayStats: {
                completedPomodoros: 0,
                totalFocusTime: 0,
                currentStreak: this.data.todayStats.currentStreak
              }
            });
          }
        }
      } catch (e) {
        console.error('加载学习数据失败:', e);
      }
    }
  })