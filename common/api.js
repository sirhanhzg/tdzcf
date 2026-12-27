import { request } from './request'
import { USE_MOCK } from './config'

/** 登录：POST /wechat/tdzcf/login（同 yyt.java 的 bfb/login，参数 username/password） */
export function login(username, password, loginType) {
  if (USE_MOCK) return Promise.resolve(mockLogin(username, password))
  return request('/tdzcf/login', 'POST', loginType ? { username, password, loginType } : { username, password })
}

/** 首页统计：审方统计 + 处方统计 */
export function getNums() {
  if (USE_MOCK) return Promise.resolve({ code: 200, msg: '成功', data: mockNums() })
  return request('/tdzcf/nums', 'POST', {})
}

/** 数据分析：近 N 天趋势，返回 [{ fullDay, auditRp, rp }] */
export function getChart(days) {
  if (USE_MOCK) return Promise.resolve({ code: 200, msg: '成功', data: mockChart(days) })
  return request('/tdzcf/chart', 'POST', { days })
}

/** 机构下拉列表 */
export function getHospitals() {
  if (USE_MOCK) return Promise.resolve({ code: 200, msg: '成功', data: mockHospitals() })
  return request('/tdzcf/hospitals', 'POST', {})
}

/** 电子处方到期统计：{ expireDate, daysLeft, expireNotice, expired }，供首页持续显示续费提醒 */
export function getExpire() {
  if (USE_MOCK) return Promise.resolve({ code: 200, msg: '成功', data: { expireDate: '', daysLeft: -1, expireNotice: '', expired: false } })
  return request('/tdzcf/expire', 'POST', {})
}

/* ==================== 电子处方·处方申请 ==================== */

/** 药品字典：b_rxgoodsv，keyword/pageno/size */
export function getRxGoods(params) {
  if (USE_MOCK) return Promise.resolve({ code: 200, msg: '成功', data: { list: [], total: 0 } })
  return request('/tdzcf/rx/goods', 'POST', params || {})
}

/** 药品明细下拉选项：从 b_rxgoodsv 真实 distinct 取值，{ 单位:[..],用法:[..],剂量单位:[..],给药途径:[..] } */
export function getRxOpts() {
  if (USE_MOCK) return Promise.resolve({ code: 200, msg: '成功', data: { 单位: [], 用法: [], 剂量单位: [], 给药途径: [] } })
  return request('/tdzcf/rx/opts', 'POST', {})
}

/** 常用药品（历史处方高频）：从 b_rxs 统计，keyword/page/size */
export function getCommonGoods(params) {
  if (USE_MOCK) return Promise.resolve({ code: 200, msg: '成功', data: { list: [], total: 0 } })
  return request('/tdzcf/rx/commongoods', 'POST', params || {})
}

/** 保存处方申请：bill + items，返回 { no } */
export function saveRx(data) {
  if (USE_MOCK) return Promise.resolve({ code: 200, msg: '成功', data: { no: 'mock' + Date.now() } })
  return request('/tdzcf/rx/save', 'POST', data)
}

/** 处方列表（本机构）：可带 sts/name 过滤 */
export function getRxList(params) {
  if (USE_MOCK) return Promise.resolve({ code: 200, msg: '成功', data: [] })
  return request('/tdzcf/rx/list', 'POST', params || {})
}

/** 处方明细：按 no */
export function getRxDetail(no) {
  if (USE_MOCK) return Promise.resolve({ code: 200, msg: '成功', data: [] })
  return request('/tdzcf/rx/detail', 'POST', { no })
}

/** 系统分类字典：category = 主诉 / 过敏史，返回标签字符串数组 */
export function getDict(params) {
  if (USE_MOCK) return Promise.resolve({ code: 200, msg: '成功', data: [] })
  return request('/tdzcf/dict', 'POST', params || {})
}

/** 患者查询：keyword 姓名/手机/证件号，返回可回填的患者记录 */
export function getMember(params) {
  if (USE_MOCK) return Promise.resolve({ code: 200, msg: '成功', data: [] })
  return request('/tdzcf/member', 'POST', params || {})
}

/* ==================== 本地管理·员工管理 ==================== */

/** 员工列表：b_userv，按本机构过滤，附带岗位下拉选项 */
export function getEmployees(params) {
  if (USE_MOCK) return Promise.resolve({ code: 200, msg: '成功', data: [], posts: [] })
  return request('/tdzcf/employee/list', 'POST', params || {})
}

/** 员工保存：仅修改，调用 save_b_user */
export function saveEmployee(data) {
  if (USE_MOCK) return Promise.resolve({ code: 200, msg: '成功', data: {} })
  return request('/tdzcf/employee/save', 'POST', data)
}

/* ==================== 在线问诊（双端聊天记录写入 b_rx.chatlog） ==================== */

/** 审方管发起在线问诊 */
export function startRxChat(data) {
  if (USE_MOCK) return Promise.resolve({ code: 200, msg: '成功', data: {} })
  return request('/tdzcf/rx/chat/start', 'POST', data)
}

/** 双端轮询问诊会话（不传 no 时查进行中会话） */
export function getRxChat(data) {
  if (USE_MOCK) return Promise.resolve({ code: 200, msg: '成功', data: {} })
  return request('/tdzcf/rx/chat/get', 'POST', data || {})
}

/** 患者端回复是/否 */
export function replyRxChat(data) {
  if (USE_MOCK) return Promise.resolve({ code: 200, msg: '成功', data: {} })
  return request('/tdzcf/rx/chat/reply', 'POST', data)
}

/** 处方笺图片：按处方编号向互联网医院公开接口取最新图片地址 */
export function getRxPaperImage(no) {
  return new Promise((resolve) => {
    uni.request({
      url: 'https://api.wprbyl.com/mall/public/prescription/paper/file',
      method: 'POST',
      data: { prescriptionId: String(no || '') },
      header: { 'Content-Type': 'application/json' },
      success: (res) => {
        const img = res.data && res.data.body && res.data.body.image
        resolve(img ? (img.indexOf('//') === 0 ? 'https:' + img : img) : '')
      },
      fail: () => resolve('')
    })
  })
}

/* ==================== 本地管理·会员管理 ==================== */

/** 会员列表：b_memberv，按本机构过滤 */
export function getMembers(params) {
  if (USE_MOCK) return Promise.resolve({ code: 200, msg: '成功', data: [] })
  return request('/tdzcf/member/list', 'POST', params || {})
}

/** 会员保存：仅修改，调用 save_b_member */
export function saveMember(data) {
  if (USE_MOCK) return Promise.resolve({ code: 200, msg: '成功', data: {} })
  return request('/tdzcf/member/save', 'POST', data)
}

/* ==================== 审方管理·处方管理 ==================== */

/** 处方管理列表：b_rxv，可按中文状态 status / 关键词 kw 过滤 */
export function getRxManage(params) {
  if (USE_MOCK) return Promise.resolve({ code: 200, msg: '成功', data: [] })
  return request('/tdzcf/rx/manage', 'POST', params || {})
}

/* ==================== 审方管理·医师管理 ==================== */

/** 医师列表：b_doctorv，可带 kw/no 过滤（无 orgno） */
export function getDoctors(params) {
  if (USE_MOCK) return Promise.resolve({ code: 200, msg: '成功', data: [] })
  return request('/tdzcf/doctor/list', 'POST', params || {})
}

/** 医师保存：save_b_doctor，返回 { no } */
export function saveDoctor(data) {
  if (USE_MOCK) return Promise.resolve({ code: 200, msg: '成功', data: { no: 'mock' + Date.now() } })
  return request('/tdzcf/doctor/save', 'POST', data)
}

/* ==================== 演示数据（后端未启动时使用） ==================== */

function mockLogin(ph, pwd) {
  if (!ph || !pwd) return { code: 400, msg: '请输入账号和密码', data: null }
  const token = 'mock-' + Date.now()
  return {
    code: 200,
    msg: '成功',
    data: { token, ph, name: '审方管理员', orgname: '知生堂·演示机构' }
  }
}

function mockNums() {
  return {
    auditToday: 128,
    auditMonth: 3652,
    auditYear: 41280,
    pharmacistService: 15620,
    rpToday: 231,
    rpMonth: 6890,
    rpTotal: 98760,
    doctorService: 23410
  }
}

function mockHospitals() {
  return [
    { id: 'all', name: '全部机构' },
    { id: '1', name: '第一人民医院' },
    { id: '2', name: '中心医院' },
    { id: '3', name: '中医院' }
  ]
}

function mockChart(days) {
  const n = Number(days) || 7
  const list = []
  const today = new Date()
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(today.getTime() - i * 86400000)
    const mm = String(d.getMonth() + 1).padStart(2, '0')
    const dd = String(d.getDate()).padStart(2, '0')
    const rp = 150 + Math.floor(Math.random() * 120)
    list.push({
      fullDay: mm + '-' + dd,
      auditRp: Math.round(rp * (0.55 + Math.random() * 0.25)),
      rp: rp
    })
  }
  return list
}
