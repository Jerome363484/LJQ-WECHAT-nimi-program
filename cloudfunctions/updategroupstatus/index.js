// cloudfunctions/updategroupstatus/index.js
const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()

exports.main = async (event, context) => {
  console.log('🚀 云函数开始执行')
  
  // 从 event 参数获取数据
  const { groupId, joined, memberCount } = event
  
  console.log('📥 接收到的参数:', { groupId, joined, memberCount })
  
  // 参数验证
  if (!groupId) {
    return {
      success: false,
      error: '缺少groupId参数'
    }
  }

  try {
    console.log('🔍 查询文档:', groupId)
    
    // 检查文档是否存在
    const doc = await db.collection('study_groups').doc(groupId).get()
    
    if (!doc.data) {
      return {
        success: false,
        error: '文档不存在'
      }
    }
    
    console.log('✅ 文档存在:', doc.data.name)
    
    // 执行更新
    const result = await db.collection('study_groups')
      .doc(groupId)
      .update({
        data: {
          joined: joined,
          memberCount: memberCount,
          updateTime: db.serverDate()
        }
      })
    
    console.log('📊 更新结果:', result.stats)
    
    // 返回成功结果
    return {
      success: true,
      updated: result.stats.updated,
      message: '更新成功'
    }
    
  } catch (error) {
    console.error('❌ 云函数执行错误:', error)
    
    return {
      success: false,
      error: error.message
    }
  }
}