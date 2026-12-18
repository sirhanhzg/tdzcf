<script>
export default {
  onLaunch() {},
  onShow() {},
  onHide() {}
}
</script>

<style lang="scss">
/* 全局基础样式：知生堂（简洁清爽） */
page {
  height: 100%;
  background: $content-bg;
  font-size: 28rpx;
  color: $text-main;
  font-family: -apple-system, BlinkMacSystemFont, 'Helvetica Neue', Helvetica,
    'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', Arial, sans-serif;
}

view, text, input, button, scroll-view {
  box-sizing: border-box;
}

button {
  padding: 0;
  margin: 0;
  background: transparent;
  line-height: inherit;
  border-radius: 0;
  font-size: inherit;
}
button::after { border: none; }

/* 滚动条美化（H5） */
::-webkit-scrollbar { width: 6px; height: 6px; }
::-webkit-scrollbar-thumb { background: #d8dce3; border-radius: 3px; }
::-webkit-scrollbar-thumb:hover { background: #b8bec9; }
::-webkit-scrollbar-track { background: transparent; }
</style>
