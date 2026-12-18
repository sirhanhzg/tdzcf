<template>
  <view class="login-page">
    <!-- Tpf 风格背景装饰：网格 + 光斑 + 浮动粒子 -->
    <view class="bg-grid"></view>
    <view class="orb orb-1"></view>
    <view class="orb orb-2"></view>
    <view class="orb orb-3"></view>
    <view v-for="n in 14" :key="n" class="particle" :style="particleStyle(n)"></view>

    <!-- 极简登录：品牌 + 输入框 + 按钮，直接浮于深蓝科技背景 -->
    <view class="login-box">
      <view class="brand">
        <text class="mark">知</text>
        <text class="name">知生堂</text>
      </view>

      <view class="field">
        <input class="field-input" type="text" v-model="username" placeholder="请输入登录账号" placeholder-class="ph" />
      </view>
      <view class="field">
        <input class="field-input" :password="!showPwd" v-model="password" placeholder="请输入登录密码" placeholder-class="ph" />
        <text class="eye" @click="showPwd = !showPwd">{{ showPwd ? '🙈' : '👁' }}</text>
      </view>

      <label class="remember">
        <checkbox :checked="remember" @click="remember = !remember" color="#307a53" />
        <text>记住我</text>
      </label>

      <view class="tips" v-if="error">{{ error }}</view>
      <view class="submit" :class="{ disabled: loading }" @click="onLogin">
        <text>{{ loading ? '登录中…' : '登 录' }}</text>
      </view>
    </view>
  </view>
</template>

<script>
import { login } from '@/common/api'
import { setToken, setUser } from '@/common/auth'

export default {
  name: 'LoginView',
  data() {
    return {
      username: '',
      password: '',
      showPwd: false,
      loading: false,
      error: '',
      remember: false
    }
  },
  created() {
    const saved = uni.getStorageSync('zst_remember')
    if (saved && saved.u) {
      this.username = saved.u
      this.password = saved.p || ''
      this.remember = true
    }
  },
  methods: {
    /* Tpf 风格：随机分布的背景光点 */
    particleStyle(n) {
      const seed = (n * 73) % 100
      return {
        left: (seed * 0.97 + 2) + '%',
        top: ((n * 37) % 92 + 3) + '%',
        width: ((n % 3) + 2) + 'px',
        height: ((n % 3) + 2) + 'px',
        animationDelay: (n % 7) * 0.8 + 's',
        animationDuration: (6 + (n % 5)) + 's'
      }
    },
    onLogin() {
      if (this.loading) return
      const u = (this.username || '').trim()
      const p = (this.password || '').trim()
      if (!u) { this.error = '请输入账号'; return }
      if (!p) { this.error = '请输入密码'; return }
      if (this.remember) uni.setStorageSync('zst_remember', { u: u, p: p })
      else uni.removeStorageSync('zst_remember')
      this.error = ''
      this.loading = true
      login(u, p)
        .then((res) => {
          const d = res.data || {}
          setToken(d.token)
          setUser(d)
          // 单页模式：通知父组件切入主界面，不跳转页面
          this.$emit('success', d)
        })
        .catch((err) => {
          this.error = err.msg || '登录失败，请重试'
        })
        .finally(() => {
          this.loading = false
        })
    }
  }
}
</script>

<style lang="scss" scoped>
.login-page {
  position: relative;
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background:
    radial-gradient(1100rpx 600rpx at 82% 108%, rgba(48,122,83,.16), transparent 60%),
    radial-gradient(900rpx 500rpx at -8% -18%, rgba(143,185,159,.20), transparent 55%),
    linear-gradient(160deg, #f7f3e9 0%, #eceae4 100%);
  overflow: hidden;
}
/* 纸张绿背景装饰：淡绿网格 + 柔光斑 + 浮动粒子 */
.bg-grid { position:absolute; left:0; top:0; right:0; bottom:0; pointer-events:none;
  background-image:
    linear-gradient(rgba(48,122,83,.06) 2rpx, transparent 2rpx),
    linear-gradient(90deg, rgba(48,122,83,.06) 2rpx, transparent 2rpx);
  background-size:88rpx 88rpx;
  -webkit-mask-image:radial-gradient(ellipse at 30% 40%, #000 30%, transparent 75%);
  mask-image:radial-gradient(ellipse at 30% 40%, #000 30%, transparent 75%); }
.orb { position:absolute; border-radius:50%; filter:blur(60rpx); opacity:.45; pointer-events:none;
  animation:float 9s ease-in-out infinite; }
.orb-1 { width:640rpx; height:640rpx; left:6%; top:12%; background:rgba(48,122,83,.22); }
.orb-2 { width:520rpx; height:520rpx; right:18%; bottom:-6%; background:rgba(143,185,159,.28); animation-delay:2s; }
.orb-3 { width:320rpx; height:320rpx; left:42%; bottom:16%; background:rgba(74,158,116,.22); animation-delay:4s; }
@keyframes float { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-52rpx)} }
.particle { position:absolute; border-radius:50%; background:rgba(48,122,83,.5);
  box-shadow:0 0 16rpx rgba(48,122,83,.4); animation:rise linear infinite; opacity:.5; pointer-events:none; }
@keyframes rise { 0%{transform:translateY(0);opacity:.1} 30%{opacity:.5} 100%{transform:translateY(-280rpx);opacity:0} }
/* 极简登录：无卡片，元素直接浮于米白纸张背景（深色文字） */
.login-box { position: relative; z-index: 2; width: 600rpx; max-width: 92vw; }
.brand { display: flex; align-items: center; justify-content: center; gap: 18rpx; margin-bottom: 28rpx; }
.brand .mark {
  width: 62rpx; height: 62rpx; border-radius: 14rpx;
  background: linear-gradient(135deg, #4a9e74, #307a53); color: #fff;
  font-size: 38rpx; font-weight: 600; display: flex; align-items: center; justify-content: center;
}
.brand .name { font-size: 42rpx; font-weight: 700; letter-spacing: 4rpx; color: #2f5a44; }

.field {
  display: flex; align-items: center; height: 80rpx; padding: 0 24rpx; margin-bottom: 24rpx; border-radius: 6rpx;
  background: #fff; border: 2rpx solid #ddd4bd; box-shadow: 0 2rpx 8rpx rgba(29,33,41,.05);
}
.field-input { flex: 1; min-width: 0; height: 100%; font-size: 26rpx; color: $text-main; }
.ph { color: #b0b6bf; }
.eye { font-size: 28rpx; padding: 0 12rpx; }

.remember { display: flex; align-items: center; gap: 12rpx; margin: 4rpx 0 28rpx; font-size: 24rpx; color: #7d7563; }
.tips { margin: -12rpx 0 16rpx; font-size: 24rpx; color: $danger; text-align: left; }
.submit {
  height: 80rpx; border-radius: 6rpx; background: #307a53; color: #fff;
  font-size: 26rpx; font-weight: 600; letter-spacing: 8rpx;
  display: flex; align-items: center; justify-content: center;
}
.submit.disabled { opacity: .7; }
</style>
