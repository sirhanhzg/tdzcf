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
        <view class="home-index-container">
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
        <view class="page-foot">© 2026 知生堂 · 处方审核与数据分析平台</view>
      </scroll-view>
    </view>
    </view>
  </view>
</template>

<script>
import LoginView from '@/components/login-view.vue'
import { getNums, getChart, getExpire } from '@/common/api'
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
      expireNoticeApi: ''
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
    /** 选中子菜单并高亮 */
    clickSub(gi, ci) {
      this.activeSub = gi + '-' + ci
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

@media (max-width: 900px) {
  .date-con { display: none; }
  .rp-audit { min-width: 45%; }
}
</style>
