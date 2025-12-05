// app.js
App({
    globalData: {
      groupsUpdated: false
    },
    
    onLaunch: function () {
      console.log('小程序启动');
      
      // 初始化云开发
      if (!wx.cloud) {
        console.error('请使用 2.2.3 或以上的基础库以使用云能力');
      } else {
        wx.cloud.init({
          env: 'cloud1-6gmbshnk14c4fada',
          traceUser: true,
        });
      }
    },
    
    onShow: function (options) {
      console.log('小程序显示');
    },
    
    onHide: function () {
      console.log('小程序隐藏');
    }
  })
