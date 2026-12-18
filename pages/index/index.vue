<template>
  <view class="single-page">
    <!-- 未登录：显示登录组件（单页内切换，不跳转页面） -->
    <LoginView v-if="!logged" @success="onLoginSuccess" />

    <!-- 已登录：显示主界面 -->
    <view v-else class="app-shell">
    <!-- ============ 顶部通栏：参考站头图 80px ============ -->
    <view class="app-header">
      <view class="header-left">
        <view class="logo-mark">知</view>
        <view class="logo-text">
          <text class="t1">知生堂</text>
        </view>
        <view class="hospital">{{ orgName }}</view>
        <text class="date-con">{{ todayText }}</text>
      </view>
      <view class="header-right">
        <view class="avatar">{{ avatarChar }}</view>
        <text class="user-name">{{ userName }}</text>
        <view class="logout" @click="onLogout">退出</view>
      </view>
    </view>

    <!-- 电子处方到期提醒（到期前一个月显示） -->
    <view v-if="expireNotice" class="expire-notice">
      <text class="en-icon">!</text>
      <text class="en-text">{{ expireNotice }}</text>
    </view>

    <view class="body-row">
      <!-- ============ 侧边栏 ============ -->
      <view class="sidebar">
        <scroll-view class="menu-scroll" scroll-y>
          <view class="menu">
            <view class="menu-item" :class="{ active: activeKey === 'workbench' }" @click="goSection('workbench')">
              <text class="mi-ico">◈</text><text class="mi-name">工作台</text>
            </view>

            <view v-for="(g, gi) in menuGroups" :key="'g' + gi">
              <view class="menu-parent" :class="{ open: openGroup === gi }" @click="toggleMenu(gi)">
                <view class="mp-l"><text class="mp-ico">{{ g.icon }}</text><text>{{ g.name }}</text></view>
                <text class="mp-arrow">⌃</text>
              </view>
              <view class="submenu" v-show="openGroup === gi">
                <view
                  class="sub-item"
                  v-for="(child, ci) in g.children"
                  :key="'s' + gi + '-' + ci"
                  :class="{ active: activeSub === gi + '-' + ci }"
                  @click="clickSub(gi, ci)">{{ child }}</view>
              </view>
            </view>

            <view class="menu-item" @click="onLogout">
              <text class="mi-ico">⎋</text><text class="mi-name">退出登录</text>
            </view>
          </view>
        </scroll-view>
        <view class="sidebar-foot">v1.0.0 · 知生堂</view>
      </view>

      <!-- ============ 主内容区 ============ -->
      <scroll-view class="content" scroll-y>
        <!-- 视图1：工作台首页统计 -->
        <view class="home-index-container" v-if="currentView === 'home'">
          <!-- 审方统计 -->
          <view class="title-row">
            <text class="tr-title">审方统计</text>
            <view class="audit-count-card">待审核处方 {{ nums.auditToday || 0 }}</view>
          </view>
          <view class="cards-row">
            <view
              class="rp-audit"
              :class="{ 'first-card': index === 0 }"
              v-for="(item, index) in auditStats"
              :key="item.key">
              <text class="rp-audit-desc">{{ item.label }}</text>
              <view class="rp-audit-title">
                <image class="rp-icon" :src="item.icon" mode="aspectFit"></image>
                <text class="rp-num">{{ item.value }}</text><text class="rp-unit">条</text>
              </view>
            </view>
          </view>

          <!-- 处方统计 -->
          <view class="title-row"><text class="tr-title">处方统计</text></view>
          <view class="cards-row">
            <view
              class="rp-audit"
              :class="{ 'first-card': index === 0 }"
              v-for="(item, index) in rpStats"
              :key="item.key">
              <text class="rp-audit-desc">{{ item.label }}</text>
              <view class="rp-audit-title">
                <image class="rp-icon" :src="item.icon" mode="aspectFit"></image>
                <text class="rp-num">{{ item.value }}</text><text class="rp-unit">条</text>
              </view>
            </view>
          </view>

          <!-- 数据分析 -->
          <view class="statistics-content" id="chart">
            <view class="title-row statistics-title">
              <text class="tr-title">数据分析</text>
              <view class="select-option-content">
                <text>近</text>
                <picker mode="selector" :range="dayOptions" @change="onDayPick">
                  <view class="sel-box">{{ days }}</view>
                </picker>
                <text>天</text>
              </view>
            </view>
            <view class="chart-card">
              <view class="chart-legend">
                <view class="lg"><text class="lg-dot a"></text>审方数量</view>
                <view class="lg"><text class="lg-dot b"></text>处方数量</view>
              </view>
              <view class="chart-area">
                <view class="grid-line" v-for="g in 5" :key="'g' + g"></view>
                <view class="chart-bars">
                  <view class="bar-group" v-for="(row, i) in chartData" :key="i">
                    <view class="bars">
                      <view class="bar bar-a" :style="{ height: barHeight(row.auditRp, maxVal) }"></view>
                      <view class="bar bar-b" :style="{ height: barHeight(row.rp, maxVal) }"></view>
                    </view>
                    <text class="bar-label">{{ row.fullDay }}</text>
                  </view>
                </view>
              </view>
            </view>
          </view>
        </view>

        <!-- 视图2：处方申请 -->
        <view class="rx-apply" v-else-if="currentView === 'rxApply'">
          <view class="rx-head">
            <text class="rx-title">处方申请</text>
            <text class="rx-sub">填写患者信息与药品，提交后进入药师审核</text>
          </view>

          <!-- 处方类型 -->
          <view class="rx-card">
            <view class="rx-card-title">处方类型</view>
            <view class="rx-row">
              <view class="rx-radio" :class="{ on: rxForm.preType === 1 }" @click="rxForm.preType = 1">西/中成药</view>
              <view class="rx-radio" :class="{ on: rxForm.preType === 2 }" @click="rxForm.preType = 2">中药</view>
            </view>
          </view>

          <!-- 患者信息 -->
          <view class="rx-card">
            <view class="rx-card-title">患者信息</view>
            <view class="rx-grid">
              <view class="rx-field"><text class="rx-label">姓名</text><input class="rx-input" v-model="rxForm.name" placeholder="请输入姓名" /></view>
              <view class="rx-field"><text class="rx-label">性别</text>
                <view class="rx-row inline">
                  <view class="rx-radio sm" :class="{ on: rxForm.sex === 1 }" @click="rxForm.sex = 1">男</view>
                  <view class="rx-radio sm" :class="{ on: rxForm.sex === 0 }" @click="rxForm.sex = 0">女</view>
                </view>
              </view>
              <view class="rx-field"><text class="rx-label">年龄</text><input class="rx-input" v-model="rxForm.oldyear" placeholder="岁" /></view>
              <view class="rx-field"><text class="rx-label">手机号</text><input class="rx-input" v-model="rxForm.tell" placeholder="请输入手机号" /></view>
              <view class="rx-field full"><text class="rx-label">身份证号</text><input class="rx-input" v-model="rxForm.idno" placeholder="请输入身份证号" /></view>
              <view class="rx-field full"><text class="rx-label">主诉</text><input class="rx-input" v-model="rxForm.memo" placeholder="请输入主诉" /></view>
              <view class="rx-field full"><text class="rx-label">过敏史</text><input class="rx-input" v-model="rxForm.allergy" placeholder="请输入过敏史" /></view>
              <view class="rx-field full"><text class="rx-label">诊断</text><input class="rx-input" v-model="rxForm.diag" placeholder="请输入诊断" /></view>
            </view>
          </view>

          <!-- 药品信息 -->
          <view class="rx-card">
            <view class="rx-card-title">
              <text>药品信息</text>
              <view class="rx-add-btn" @click="openGoods">+ 添加药品</view>
            </view>
            <view v-if="rxItems.length === 0" class="rx-empty">暂无药品，请点击"添加药品"选择</view>
            <view v-else class="rx-item" v-for="(it, idx) in rxItems" :key="idx">
              <view class="ri-line"><text class="ri-name">{{ it.名称 }}</text><text class="ri-spec">{{ it.规格 }}</text>
                <text class="ri-del" @click="removeRxItem(idx)">移除</text></view>
              <view class="ri-meta">数量 {{ it.数量 }}{{ it.单位 }} · {{ it.用法 }} · {{ it.用量 }}{{ it.剂量单位 }} · {{ it.给药途径 }} · {{ it.用药天数 }}天</view>
            </view>
          </view>

          <view class="rx-submit-row">
            <view class="rx-submit" :class="{ disabled: rxSaving }" @click="submitRx">{{ rxSaving ? '提交中…' : '提交申请' }}</view>
          </view>
        </view>

        <!-- 药品选择弹层 -->
        <view class="goods-mask" v-if="goodsPanel" @click="closeGoods">
          <view class="goods-panel" @click.stop>
            <view class="gp-head">
              <text class="gp-title">选择药品</text>
              <text class="gp-close" @click="closeGoods">关闭</text>
            </view>
            <view class="gp-search">
              <input class="gp-input" v-model="goodsKeyword" placeholder="输入药品名称/助记码/条码搜索" @confirm="searchGoods" />
              <view class="gp-search-btn" @click="searchGoods">查询</view>
            </view>
            <scroll-view class="gp-list" scroll-y>
              <view v-if="goodsLoading" class="gp-empty">加载中…</view>
              <view v-else-if="goodsList.length === 0" class="gp-empty">暂无药品数据</view>
              <view class="gp-item" v-for="(g, i) in goodsList" :key="i" @click="addRxItem(g)">
                <view class="gp-item-l">
                  <text class="gp-name">{{ g['名称'] }}</text>
                  <text class="gp-spec">{{ g['规格'] }} · {{ g['单位'] }} · {{ g['成分类别'] }}</text>
                </view>
                <text class="gp-add">选择</text>
              </view>
            </scroll-view>
          </view>
        </view>

        <view class="page-foot">© 2026 知生堂 · 处方审核与数据分析平台</view>
      </scroll-view>
    </view>
    </view>
  </view>
</template>

<script>
import LoginView from '@/components/login-view.vue'
import { getNums, getChart, getExpire, getRxGoods, saveRx } from '@/common/api'
import { getUser, getToken, clearAuth } from '@/common/auth'

export default {
  components: { LoginView },
  data() {
    return {
      logged: false,
      activeKey: 'workbench',
      days: 7,
      dayOptions: [7, 15, 30],
      nums: {},
      chartData: [],
      openGroup: -1,
      activeSub: '',
      menuGroups: [
        { name: '电子处方', icon: '⊞', children: ['处方申请', '药师审核', '纸质处方', '处方列表', '处方管理', '审方管理'] },
        { name: '复诊购药', icon: '✚', children: ['购药申请', '购药记录'] },
        { name: '本地管理', icon: '▤', children: ['药品申请', '药品管理', '药方管理', '病例管理', '门店管理', '员工管理', '会员管理', '历史处方列表', '作废处方列表', '推送列表', '下载管理', '设置'] }
      ],
      error: '',
      expireNoticeApi: '',
      // 内容视图：home=工作台统计，rxApply=处方申请
      currentView: 'home',
      // 处方申请-患者信息（对应 save_b_rx 的 bill 参数）
      rxForm: {
        preType: 1,       // 1 西/中成药 2 中药 -> msort
        name: '', sex: 1, oldyear: '', oldmth: '', wht: '',
        idsort: 1, idno: '', guardian: '', guardianidsort: 0, guardianidno: '', guardianph: '',
        addr: '', tell: '', allergy: '', total: '', memo: '', imgurl: '',
        askway: 0, fvisit: 1, diag: ''
      },
      // 处方申请-药品明细
      rxItems: [],
      // 药品选择弹层
      goodsPanel: false,
      goodsKeyword: '',
      goodsList: [],
      goodsLoading: false,
      rxSaving: false
    }
  },
  computed: {
    todayText() {
      const d = new Date()
      const week = ['日', '一', '二', '三', '四', '五', '六'][d.getDay()]
      return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日 星期${week}`
    },
    userName() {
      const u = getUser()
      return (u && (u['姓名'] || u['手机'] || u.name)) || '管理员'
    },
    avatarChar() {
      return this.userName.charAt(0)
    },
    orgName() {
      const u = getUser()
      // 严格显示登录用户所在门店的全称（机构字段），不回退到公司名
      return (u && u['机构']) || ''
    },
    expireNotice() {
      // 首页加载后由 expire 接口刷新；接口未返回时用登录数据里的文案兜底
      if (this.expireNoticeApi !== '') return this.expireNoticeApi
      const u = getUser()
      return (u && u.expireNotice) || ''
    },
    auditStats() {
      const n = this.nums
      const o = '/static/ref/audit-icon-green.png', b = '/static/ref/rp-icon-lightgreen.png'
      return [
        { key: 'a1', label: '今日审方数', value: n.auditToday || 0, icon: o },
        { key: 'a2', label: '本月总审方数', value: n.auditMonth || 0, icon: b },
        { key: 'a3', label: '年度总审方数', value: n.auditYear || 0, icon: o },
        { key: 'a4', label: '药师服务总次数', value: n.pharmacistService || 0, icon: b }
      ]
    },
    rpStats() {
      const n = this.nums
      const o = '/static/ref/audit-icon-green.png', b = '/static/ref/rp-icon-lightgreen.png'
      return [
        { key: 'r1', label: '今日处方数', value: n.rpToday || 0, icon: o },
        { key: 'r2', label: '本月处方总数', value: n.rpMonth || 0, icon: b },
        { key: 'r3', label: '历史总处方数', value: n.rpTotal || 0, icon: o },
        { key: 'r4', label: '医生服务总次数', value: n.doctorService || 0, icon: b }
      ]
    },
    maxVal() {
      let m = 1
      this.chartData.forEach((r) => {
        m = Math.max(m, Number(r.rp) || 0, Number(r.auditRp) || 0)
      })
      // 取整到整十，留一点顶部空间
      return Math.ceil(m / 10) * 10 || 10
    }
  },
  onLoad() {
    // 单页模式：有登录态则校验后进入主界面，否则显示登录组件
    if (!getUser() || !getToken()) {
      this.logged = false
      return
    }
    getNums().then((res) => {
      this.nums = res.data || {}
      this.logged = true
      this.loadChart()
      this.loadExpire()
    }).catch((err) => this.handleAuthError(err))
  },
  onShow() {
    if (!getUser() || !getToken()) this.logged = false
  },
  methods: {
    /** 登录组件成功回调：切入主界面并加载数据 */
    onLoginSuccess(d) {
      this.nums = {}
      this.logged = true
      this.activeKey = 'workbench'
      this.openGroup = -1
      this.activeSub = ''
      this.currentView = 'home'
      getNums().then((res) => {
        this.nums = res.data || {}
        this.loadChart()
        this.loadExpire()
      }).catch((err) => this.handleAuthError(err))
    },
    /** 首页加载时刷新电子处方到期提醒（接口驱动，登录文案兜底） */
    loadExpire() {
      getExpire().then((res) => {
        const d = res.data || {}
        this.expireNoticeApi = d.expireNotice || ''
      }).catch((err) => this.handleAuthError(err))
    },
    /** 统一处理鉴权失败：401/400 一律清登录态回登录视图 */
    handleAuthError(err) {
      if (err && (err.code === 401 || err.code === -1)) {
        this.toLogin()
      }
    },
    toLogin() {
      clearAuth()
      this.logged = false
    },
    /** 展开/收起菜单组 */
    toggleMenu(gi) {
      this.openGroup = this.openGroup === gi ? -1 : gi
    },
    /** 选中子菜单并高亮；'处方申请'(0-0)切到处方申请视图，工作台回首页 */
    clickSub(gi, ci) {
      this.activeSub = gi + '-' + ci
      if (gi === 0 && ci === 0) {
        this.currentView = 'rxApply'
      } else if (gi === 0 && ci === 3) {
        // 处方列表暂未构建，停留首页并提示（后续模块实现）
        this.currentView = 'home'
        uni.showToast({ icon: 'none', title: '处方列表模块构建中' })
      } else {
        this.currentView = 'home'
      }
    },
    /* ====== 处方申请 ====== */
    /** 打开药品选择弹层 */
    openGoods() {
      this.goodsPanel = true
      this.goodsKeyword = ''
      this.searchGoods()
    },
    closeGoods() { this.goodsPanel = false },
    /** 查询药品字典（b_rxgoodsv） */
    searchGoods() {
      this.goodsLoading = true
      getRxGoods({ keyword: this.goodsKeyword, page: 1, size: 50 }).then((res) => {
        this.goodsList = (res.data && res.data.list) || []
        this.goodsLoading = false
      }).catch((err) => { this.goodsLoading = false; this.handleAuthError(err) })
    },
    /** 选中一个药品加入处方明细 */
    addRxItem(g) {
      this.rxItems.push({
        名称: g['名称'] || '', 规格: g['规格'] || '', 数量: 1,
        单位: g['单位'] || '', 用法: g['用法'] || '一日三次', 用量: g['用量'] || 1,
        剂量单位: g['剂量单位'] || '', 给药途径: g['给药途径'] || '口服',
        用药天数: 2, 备注: '', 系统码: g['系统码'] || ''
      })
      this.goodsPanel = false
      uni.showToast({ icon: 'none', title: '已添加：' + (g['名称'] || '') })
    },
    /** 移除药品明细 */
    removeRxItem(idx) { this.rxItems.splice(idx, 1) },
    /** 提交处方申请：调用 save_b_rx */
    submitRx() {
      if (!this.rxForm.name || !String(this.rxForm.name).trim()) {
        uni.showToast({ icon: 'none', title: '请填写患者姓名' }); return
      }
      if (this.rxItems.length === 0) {
        uni.showToast({ icon: 'none', title: '请添加药品' }); return
      }
      this.rxSaving = true
      // msort 用 preType：1 西中成药 / 2 中药；six=性别；askway=问诊方式；fvisit=复诊
      const bill = Object.assign({}, this.rxForm, {
        msort: Number(this.rxForm.preType) - 1,
        six: Number(this.rxForm.sex)
      })
      saveRx({ bill, items: this.rxItems }).then((res) => {
        this.rxSaving = false
        if (res.code === 200) {
          const no = (res.data && res.data.no) || ''
          uni.showModal({
            title: '申请成功',
            content: '处方编号：' + no,
            success: () => { this.resetRxForm(); this.currentView = 'home' }
          })
        } else {
          uni.showToast({ icon: 'none', title: res.msg || '保存失败' })
        }
      }).catch((err) => { this.rxSaving = false; this.handleAuthError(err) })
    },
    /** 重置处方表单 */
    resetRxForm() {
      this.rxItems = []
      this.rxForm.name = ''; this.rxForm.oldyear = ''; this.rxForm.tell = ''
      this.rxForm.idno = ''; this.rxForm.allergy = ''; this.rxForm.diag = ''; this.rxForm.memo = ''
    },
    loadChart() {
      getChart(this.days).then((res) => { this.chartData = res.data || [] }).catch((err) => this.handleAuthError(err))
    },
    switchDays(d) {
      this.days = d
      this.loadChart()
    },
    onDayPick(e) {
      this.days = this.dayOptions[Number(e.detail.value)]
      this.loadChart()
    },
    barHeight(v, max) {
      const h = Math.round((Number(v) / max) * 100)
      return Math.max(h, 2) + '%'
    },
    goSection(key) {
      this.activeKey = key
      if (key === 'workbench') { this.currentView = 'home'; this.activeSub = '' }
      // #ifdef H5
      const map = { workbench: '', audit: 'audit', rp: 'rp', chart: 'chart' }
      const el = document.getElementById(map[key])
      if (el && el.scrollIntoView) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
      // #endif
    },
    onLogout() {
      uni.showModal({
        title: '提示',
        content: '确定退出登录吗？',
        success: (res) => {
          if (res.confirm) {
            clearAuth()
            this.nums = {}
            this.chartData = []
            this.logged = false
          }
        }
      })
    }
  }
}
</script>

<style lang="scss" scoped>
/* 单页根容器：登录视图与主界面在此切换 */
.single-page { min-height: 100vh; }
.app-shell {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  background: #e8e6df; /* 截图浅灰工作区 */
}

/* ===== 顶部工具条：米黄底 + 深绿控件（WebPrint 配色） ===== */
.app-header {
  position: sticky;
  top: 0;
  z-index: 20;
  height: 128rpx;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 40rpx;
  background: linear-gradient(180deg, #f7f3e9 0%, #e9e2cf 100%);
  border-bottom: 2rpx solid #ded4bb;
}
.header-left, .header-right { display: flex; align-items: center; }
.logo-mark {
  width: 72rpx; height: 72rpx; border-radius: 8rpx;
  background: #307a53; color: #fff;
  display: flex; align-items: center; justify-content: center;
  font-size: 40rpx; font-weight: 600;
}
.logo-text { display: flex; flex-direction: column; margin-left: 18rpx; }
.logo-text .t1 { font-size: 32rpx; font-weight: 700; color: #3a352c; line-height: 1.1; }
.hospital {
  background: rgba(255,255,255,.6); border: 2rpx solid #ded4bb; border-radius: 8rpx;
  padding: 10rpx 20rpx; margin-left: 48rpx;
  font-size: 26rpx; color: #4a463e;
}
.date-con { font-size: 24rpx; color: #7d7563; margin-left: 32rpx; }
.avatar {
  width: 72rpx; height: 72rpx; border-radius: 8rpx;
  background: #307a53; color: #fff; font-size: 32rpx; font-weight: 600;
  display: flex; align-items: center; justify-content: center;
}
.user-name { font-size: 28rpx; color: #3a352c; margin: 0 28rpx; }
.logout {
  font-size: 26rpx; color: #fff; background: #307a53;
  padding: 10rpx 26rpx; border-radius: 8rpx;
}
.logout:hover { background: #27694a; }

/* ===== 电子处方到期提醒 ===== */
.expire-notice {
  position: sticky;
  top: 128rpx;
  z-index: 19;
  display: flex; align-items: center;
  padding: 18rpx 50rpx;
  background: #fff4d6;
  border-bottom: 2rpx solid #f0d68a;
  color: #9a6a1f;
  font-size: 26rpx;
}
.en-icon {
  width: 36rpx; height: 36rpx; line-height: 36rpx; text-align: center;
  border-radius: 50%; background: #d98a1f; color: #fff;
  font-weight: 700; margin-right: 16rpx; flex-shrink: 0;
}
.en-text { line-height: 1.5; }

/* ===== 主体 ===== */
.body-row { display: flex; flex: 1; min-height: 0; }
.sidebar {
  position: sticky;
  top: 128rpx;
  width: 400rpx;
  flex-shrink: 0;
  height: calc(100vh - 128rpx);
  background: #f2ecdc;
  border-right: 2rpx solid #ded4bb;
  display: flex;
  flex-direction: column;
}
.menu-scroll { flex: 1; height: 0; }
.menu { padding: 24rpx 0; }
.menu-item {
  display: flex; align-items: center;
  height: 96rpx; padding: 0 44rpx;
  color: #7d7563; font-size: 28rpx;
}
.menu-item.active { background: #307a53; color: #fff; font-weight: 600; }
.mi-ico { width: 48rpx; font-size: 32rpx; }
/* 可展开菜单组 */
.menu-parent {
  display: flex; align-items: center; justify-content: space-between;
  height: 96rpx; padding: 0 36rpx 0 44rpx; color: #2f5a44; font-size: 30rpx;
}
.menu-parent .mp-l { display: flex; align-items: center; gap: 16rpx; }
.menu-parent .mp-ico { width: 48rpx; font-size: 34rpx; color: #307a53; }
.menu-parent .mp-arrow { font-size: 24rpx; color: #a89f8c; transition: transform .2s; }
.menu-parent.open .mp-arrow { transform: rotate(180deg); }
.sub-item {
  display: flex; align-items: center; height: 88rpx; padding: 0 44rpx 0 116rpx;
  color: #2f5a44; font-size: 28rpx;
}
.sub-item.active { background: #f5f5f5; color: #27694a; font-weight: 600; }
.sidebar-foot {
  padding: 24rpx; text-align: center;
  font-size: 20rpx; color: #a89f8c;
  border-top: 1rpx solid #d5e6d9;
}

.content { flex: 1; height: calc(100vh - 128rpx); padding: 0 40rpx 48rpx; background: #fff; }

/* ===== 统计卡片 ===== */
.title-row { display: flex; align-items: center; justify-content: space-between; padding: 20rpx 40rpx; }
.tr-title { font-size: 32rpx; font-weight: 600; color: #3a352c; }
.audit-count-card {
  margin-top: -10rpx; background: #27694a; height: 70rpx; line-height: 70rpx;
  padding: 0 20rpx; color: #fff; border-radius: 10rpx; font-size: 26rpx;
}
.cards-row { display: flex; margin-bottom: 16rpx; }
.rp-audit {
  margin-right: 40rpx; flex: 1; height: 240rpx;
  background-image: url('/static/ref/rp-bg.png'); background-size: 100% 100%;
  background-repeat: no-repeat; background-position: center;
  border: 2rpx solid #d5c9a8; border-radius: 10rpx; box-sizing: border-box;
  display: flex; flex-direction: column; align-items: center; justify-content: center;
}
.rp-audit.first-card { margin-left: 40rpx; }
.rp-audit-desc { font-size: 28rpx; color: #7d7563; line-height: 40rpx; }
.rp-audit-title { display: flex; align-items: center; margin-top: 20rpx; }
.rp-icon { width: 60rpx; height: 60rpx; margin-right: 8rpx; }
.rp-num { font-size: 56rpx; font-weight: 500; color: #3a352c; line-height: 48rpx; }
.rp-unit { font-size: 28rpx; color: #7d7563; margin-left: 8rpx; align-self: flex-end; }

/* ===== 数据分析 ===== */
.statistics-content { position: relative; margin-top: 24rpx; }
.statistics-title { position: absolute; top: 20rpx; left: 0; right: 0; z-index: 10; }
.select-option-content { display: flex; align-items: center; font-size: 26rpx; color: #7d7563; }
.sel-box {
  min-width: 100rpx; text-align: center; padding: 6rpx 16rpx; margin: 0 12rpx;
  border: 2rpx solid #d5c9a8; border-radius: 8rpx; background: #fff;
}
.chart-card {
  background: #fff; border-radius: 16rpx; padding: 120rpx 32rpx 40rpx;
  border: 2rpx solid #f3f6fa;
}
.chart-legend { display: flex; align-items: center; margin-bottom: 32rpx; }
.lg { display: flex; align-items: center; margin-right: 48rpx; font-size: 24rpx; color: #7d7563; }
.lg-dot { width: 20rpx; height: 20rpx; border-radius: 6rpx; margin-right: 14rpx; }
.lg-dot.a { background: #307a53; }
.lg-dot.b { background: #8fb99f; }
.chart-area { position: relative; height: 640rpx; padding-left: 60rpx; }
.grid-line { position: absolute; left: 60rpx; right: 0; height: 1rpx; background: #cccccc; }
.grid-line:nth-child(1) { top: 0; }
.grid-line:nth-child(2) { top: 25%; }
.grid-line:nth-child(3) { top: 50%; }
.grid-line:nth-child(4) { top: 75%; }
.grid-line:nth-child(5) { top: 100%; }
.chart-bars {
  position: absolute; left: 60rpx; right: 0; top: 0; bottom: 0;
  display: flex; align-items: flex-end; justify-content: space-around;
}
.bar-group {
  flex: 1; height: 100%;
  display: flex; flex-direction: column; align-items: center; justify-content: flex-end;
}
.bars { flex: 1; width: 100%; display: flex; align-items: flex-end; justify-content: center; }
.bar { width: 30rpx; border-radius: 10rpx 10rpx 0 0; margin: 0 6rpx; transition: height .5s ease; }
.bar-a { background: linear-gradient(180deg, #8fb99f, #307a53); }
.bar-b { background: linear-gradient(180deg, #d5e6d9, #8fb99f); }
.bar-label { font-size: 20rpx; color: #7d7563; margin-top: 16rpx; }
.page-foot { text-align: center; font-size: 20rpx; color: #a89f8c; margin-top: 20rpx; }

/* ===== 处方申请 ===== */
.rx-apply { padding: 20rpx 40rpx 60rpx; }
.rx-head { display: flex; flex-direction: column; padding: 16rpx 0 28rpx; }
.rx-title { font-size: 38rpx; font-weight: 700; color: #3a352c; }
.rx-sub { font-size: 24rpx; color: #7d7563; margin-top: 10rpx; }
.rx-card {
  background: #fffdf8; border: 2rpx solid #e4ddca; border-radius: 14rpx;
  padding: 28rpx 32rpx; margin-bottom: 24rpx;
}
.rx-card-title {
  display: flex; align-items: center; justify-content: space-between;
  font-size: 30rpx; font-weight: 600; color: #27694a; margin-bottom: 24rpx;
}
.rx-row { display: flex; gap: 20rpx; }
.rx-row.inline { gap: 16rpx; }
.rx-radio {
  padding: 14rpx 40rpx; border: 2rpx solid #d5c9a8; border-radius: 8rpx;
  font-size: 26rpx; color: #7d7563; background: #fff;
}
.rx-radio.on { background: #307a53; color: #fff; border-color: #307a53; }
.rx-radio.sm { padding: 10rpx 36rpx; }
.rx-grid { display: flex; flex-wrap: wrap; gap: 20rpx 32rpx; }
.rx-field { width: 46%; display: flex; align-items: center; }
.rx-field.full { width: 96%; }
.rx-label { width: 140rpx; font-size: 26rpx; color: #4a463e; flex-shrink: 0; }
.rx-input {
  flex: 1; height: 72rpx; padding: 0 20rpx; font-size: 26rpx; color: #3a352c;
  border: 2rpx solid #e4ddca; border-radius: 8rpx; background: #fff;
}
.rx-add-btn {
  font-size: 26rpx; color: #fff; background: #307a53;
  padding: 10rpx 26rpx; border-radius: 8rpx;
}
.rx-empty { font-size: 26rpx; color: #a89f8c; padding: 24rpx 0; text-align: center; }
.rx-item { border-top: 1rpx solid #eee6d4; padding: 20rpx 0; }
.ri-line { display: flex; align-items: center; }
.ri-name { font-size: 28rpx; font-weight: 600; color: #3a352c; }
.ri-spec { font-size: 24rpx; color: #7d7563; margin-left: 20rpx; }
.ri-del { font-size: 24rpx; color: #b04a3a; margin-left: auto; }
.ri-meta { font-size: 24rpx; color: #8a8272; margin-top: 12rpx; line-height: 1.5; }
.rx-submit-row { display: flex; justify-content: flex-end; margin-top: 12rpx; }
.rx-submit {
  background: #307a53; color: #fff; font-size: 28rpx;
  padding: 20rpx 72rpx; border-radius: 10rpx;
}
.rx-submit.disabled { opacity: .6; }

/* 药品选择弹层 */
.goods-mask {
  position: fixed; inset: 0; z-index: 50;
  background: rgba(0,0,0,.35); display: flex; align-items: center; justify-content: center;
}
.goods-panel {
  width: 90%; max-width: 1100rpx; height: 76vh; background: #fffdf8;
  border: 2rpx solid #d5c9a8; border-radius: 16rpx; display: flex; flex-direction: column;
  padding: 28rpx 32rpx;
}
.gp-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 20rpx; }
.gp-title { font-size: 32rpx; font-weight: 600; color: #3a352c; }
.gp-close { font-size: 26rpx; color: #7d7563; }
.gp-search { display: flex; gap: 16rpx; margin-bottom: 20rpx; }
.gp-input {
  flex: 1; height: 72rpx; padding: 0 20rpx; font-size: 26rpx;
  border: 2rpx solid #e4ddca; border-radius: 8rpx; background: #fff;
}
.gp-search-btn {
  background: #307a53; color: #fff; font-size: 26rpx;
  padding: 0 36rpx; height: 72rpx; line-height: 72rpx; border-radius: 8rpx;
}
.gp-list { flex: 1; height: 0; }
.gp-empty { text-align: center; font-size: 26rpx; color: #a89f8c; padding: 60rpx 0; }
.gp-item {
  display: flex; align-items: center; justify-content: space-between;
  padding: 22rpx 16rpx; border-bottom: 1rpx solid #eee6d4;
}
.gp-item-l { display: flex; flex-direction: column; }
.gp-name { font-size: 28rpx; color: #3a352c; }
.gp-spec { font-size: 24rpx; color: #8a8272; margin-top: 8rpx; }
.gp-add { font-size: 26rpx; color: #307a53; }

@media (max-width: 900px) {
  .date-con { display: none; }
  .rp-audit { min-width: 45%; }
}
</style>
