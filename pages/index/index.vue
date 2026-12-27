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
          <text class="t1">{{ isDoctor ? '知生堂审方系统' : '知生堂' }}</text>
        </view>
        <view class="hospital" v-if="!isDoctor">{{ orgName }}</view>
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
            <view v-if="!isDoctor" class="menu-item" :class="{ active: activeKey === 'workbench' }" @click="goSection('workbench')">
              <text class="mi-ico">◈</text><text class="mi-name">工作台</text>
            </view>

            <view v-for="item in visibleMenuGroups" :key="'g' + item.gi">
              <view class="menu-parent" :class="{ open: openGroup === item.gi }" @click="toggleMenu(item.gi)">
                <view class="mp-l"><text class="mp-ico">{{ item.g.icon }}</text><text>{{ item.g.name }}</text></view>
                <text class="mp-arrow">⌃</text>
              </view>
              <view class="submenu" v-show="openGroup === item.gi">
                <view
                  class="sub-item"
                  v-for="(child, ci) in item.g.children"
                  :key="'s' + item.gi + '-' + ci"
                  :class="{ active: activeSub === item.gi + '-' + ci }"
                  @click="clickSub(item.gi, ci, child)">{{ child }}</view>
              </view>
            </view>

            <view class="menu-item" @click="clickChangePwd">
              <text class="mi-ico">✎</text><text class="mi-name">修改密码</text>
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
          </view>

          <!-- 药品类型 -->
          <view class="rx-card">
            <view class="rx-card-title">药品类型</view>
            <view class="rx-row">
              <view class="rx-radio" :class="{ on: rxForm.preType === 1 }" @click="setPreType(1)">西/中成药</view>
              <view class="rx-radio" :class="{ on: rxForm.preType === 2 }" @click="setPreType(2)">中药</view>
            </view>
          </view>

          <!-- 患者信息 -->
          <view class="rx-card">
            <view class="rx-card-title">
              <text>患者信息</text>
              <view class="rx-age-switch">
                <view class="rx-radio sm dot" :class="{ on: rxForm.six === 1 }" @click="switchAge(1)"><text class="rx-dot" :class="{ on: rxForm.six === 1 }"></text>6岁及以上</view>
                <view class="rx-radio sm dot" :class="{ on: rxForm.six === 0 }" @click="switchAge(0)"><text class="rx-dot" :class="{ on: rxForm.six === 0 }"></text>6岁以下</view>
              </view>
            </view>
            <view class="rx-grid">
              <!-- 姓名：输入即自动下拉匹配患者，选中回填；也可手动输入新姓名 -->
              <view class="rx-field name-field-wrap">
                <text class="rx-label req">姓名</text>
                <view class="name-input-wrap">
                  <input class="rx-input" v-model="rxForm.name" @focus="onNameFocus" @input="onNameInput" @blur="onNameBlur" placeholder="请输入手机号/姓名/助记码" />
                  <view class="name-dropdown" v-if="nameDropShow">
                    <view v-if="nameLoading" class="nd-item nd-empty">加载中…</view>
                    <view v-else-if="nameList.length === 0" class="nd-item nd-empty">无匹配患者，可直接手动输入</view>
                    <view v-else class="nd-item" v-for="(m, i) in nameList" :key="i" @click="pickMember(m)">
                      <text class="nd-name">{{ m.name }} · {{ m.sex === 0 ? '女' : '男' }}</text>
                      <text class="nd-spec">{{ m.tell || m.idno || '无联系方式' }} · {{ m.addr || '无地址' }}</text>
                    </view>
                  </view>
                </view>
              </view>
              <view class="rx-field"><text class="rx-label req">性别</text>
                <view class="rx-row inline">
                  <view class="rx-radio sm dot" :class="{ on: rxForm.sex === 1 }" @click="rxForm.sex = 1"><text class="rx-dot" :class="{ on: rxForm.sex === 1 }"></text>男</view>
                  <view class="rx-radio sm dot" :class="{ on: rxForm.sex === 0 }" @click="rxForm.sex = 0"><text class="rx-dot" :class="{ on: rxForm.sex === 0 }"></text>女</view>
                </view>
              </view>

              <!-- 6岁及以上：只填年龄（岁） -->
              <view class="rx-field" v-if="rxForm.six === 1"><text class="rx-label req">年龄</text><input class="rx-input" v-model="rxForm.oldyear" /></view>

              <!-- 6岁以下：年龄拆成岁+月，另有体重、监护人 -->
              <view class="rx-field" v-else><text class="rx-label req">年龄</text>
                <input class="rx-input mini" v-model="rxForm.oldyear" /><text class="rx-unit">岁</text>
                <input class="rx-input mini" v-model="rxForm.oldmth" /><text class="rx-unit">月</text>
              </view>
              <view class="rx-field" v-if="rxForm.six === 0"><text class="rx-label req">体重</text><input class="rx-input" v-model="rxForm.wht" /><text class="rx-unit">kg</text></view>

              <view class="rx-field" v-if="rxForm.six === 1"><text class="rx-label">手机号</text><input class="rx-input" v-model="rxForm.tell" /></view>
              <view class="rx-field"><text class="rx-label">证件号</text><input class="rx-input" v-model="rxForm.idno" /></view>

              <view class="rx-field child-only" v-if="rxForm.six === 0"><text class="rx-label req">监护人姓名</text><input class="rx-input" v-model="rxForm.guardian" /></view>
              <view class="rx-field child-only" v-if="rxForm.six === 0"><text class="rx-label req">监护人证件号</text><input class="rx-input" v-model="rxForm.guardianidno" /></view>
              <view class="rx-field child-only" v-if="rxForm.six === 0"><text class="rx-label req">监护人手机号</text><input class="rx-input" v-model="rxForm.guardianph" /></view>

              <view class="rx-field"><text class="rx-label">地址</text><input class="rx-input" v-model="rxForm.addr" /></view>

              <!-- 主诉：可填可选，点图标打开系统分类标签 -->
              <view class="rx-field"><text class="rx-label">主诉</text><input class="rx-input" v-model="rxForm.memo" /><text class="rx-icon-btn" @click="openDict('主诉')">▤</text></view>
              <!-- 过敏史：可填可选，默认无过敏史，点图标打开系统分类标签 -->
              <view class="rx-field"><text class="rx-label req">过敏史</text><input class="rx-input" v-model="rxForm.allergy" /><text class="rx-icon-btn" @click="openDict('过敏史')">▤</text></view>
            </view>
          </view>

          <!-- 药品信息 -->
          <view class="rx-card">
            <view class="rx-card-title rx-goods-head">
              <text class="rx-goods-title">药品信息</text>
              <view class="rx-goods-tools">
                <view class="rx-goods-search">
                  <input class="rx-input" v-model="goodsKw" placeholder="请输入条码/名称/助记码"
                         placeholder-style="font-weight: normal;"
                         @focus="onGoodsFocus" @input="onGoodsInput" @blur="onGoodsBlur" confirm-type="search" />
                  <view class="goods-dropdown" v-if="goodsDropShow">
                    <view v-if="goodsLoading" class="gd-empty">加载中…</view>
                    <view v-else-if="goodsList.length === 0" class="gd-empty">无匹配药品</view>
                    <view v-else class="gd-item" v-for="(g, i) in goodsList" :key="i" @click="addRxItem(g)">
                      <text class="gd-name">{{ g['名称'] }}</text>
                      <text class="gd-spec">{{ g['规格'] }} · {{ g['单位'] }} · {{ g['成分类别'] }} · {{ g['助记码'] }}</text>
                    </view>
                    <view class="gd-pager">
                      <text class="gd-btn" :class="{ disabled: goodsPage <= 1 }" @click="goodsGo(goodsPage - 1)">上一页</text>
                      <text class="gd-info">第 {{ goodsPage }}/{{ goodsPages }} 页 · 共 {{ goodsTotal }} 条</text>
                      <text class="gd-btn" :class="{ disabled: goodsPage >= goodsPages }" @click="goodsGo(goodsPage + 1)">下一页</text>
                    </view>
                  </view>
                </view>
                <text class="rx-common-btn" @click="openCommonGoods">常用选择</text>
              </view>
            </view>
            <view v-if="rxItems.length === 0" class="rx-empty">暂无药品，请在上方输入条码/名称/助记码选择，或点击"常用选择"</view>
            <view v-else class="rx-item" v-for="(it, idx) in rxItems" :key="idx">
              <view class="ri-line">
                <text class="ri-idx">{{ idx + 1 }}、</text>
                <text class="ri-name">{{ it.名称 }}</text>
                <input class="ri-spec-input" v-model="it.规格" />
                <input class="ri-input" type="number" v-model="it.数量" />
                <picker :range="unitOpts" :value="unitOpts.indexOf(it.单位)" @change="e=>it.单位=unitOpts[e.detail.value]">
                  <view class="ri-sel"><text class="ri-sel-txt">{{ it.单位 }}</text><text class="ri-sel-arrow">▾</text></view>
                </picker>
                <picker :range="wayOpts" :value="wayOpts.indexOf(it.用法)" @change="e=>it.用法=wayOpts[e.detail.value]">
                  <view class="ri-sel"><text class="ri-sel-txt">{{ it.用法 }}</text><text class="ri-sel-arrow">▾</text></view>
                </picker>
                <input class="ri-input" type="number" v-model="it.用量" />
                <picker :range="doseOpts" :value="doseOpts.indexOf(it.剂量单位)" @change="e=>it.剂量单位=doseOpts[e.detail.value]">
                  <view class="ri-sel"><text class="ri-sel-txt">{{ it.剂量单位 }}</text><text class="ri-sel-arrow">▾</text></view>
                </picker>
                <text class="ri-unit-txt">/次</text>
                <picker :range="routeOpts" :value="routeOpts.indexOf(it.给药途径)" @change="e=>it.给药途径=routeOpts[e.detail.value]">
                  <view class="ri-sel"><text class="ri-sel-txt">{{ it.给药途径 }}</text><text class="ri-sel-arrow">▾</text></view>
                </picker>
                <input class="ri-input days" type="number" v-model="it.用药天数" placeholder="请输入用药天数" />
              </view>
              <view class="ri-memo">
                <input type="text" v-model="it.备注" placeholder="备注" />
                <view class="ri-trash" @click="removeRxItem(idx)"></view>
              </view>
              <view class="ri-effect">
                <text class="ri-efftag" v-for="(w, wi) in (it.功效词 || [])" :key="wi"
                      :class="{ on: (it.功效选 || []).indexOf(w) >= 0 }" @click="toggleEff(idx, w)">{{ w }}</text>
                <input class="ri-eff-input" v-model="it.诊断输入" placeholder="添加诊断关键词"
                       @confirm="addDiag(idx)" @blur="addDiag(idx)" />
              </view>
            </view>

            <view class="rx-upload-block">
              <view class="rx-upload-title">上传病历信息（线下就诊的历史处方、病历或报告单）</view>
              <view class="rx-upload-box" @click="chooseMedicalImg">
                <image v-if="medicalPics.length" class="rx-upload-img" :src="medicalPics[0].imgurl" mode="aspectFill"></image>
                <text v-else class="rx-upload-plus">+</text>
              </view>
            </view>
          </view>

          <!-- 问诊信息 -->
          <view class="rx-card ask-card">
            <view class="ask-head"><text>问诊信息</text></view>
            <view class="ask-row">
              <text class="ask-label">问诊方式：</text>
              <view class="ask-radio" :class="{ on: rxForm.askway === 0 }" @click="rxForm.askway = 0">
                <text class="ask-dot" :class="{ on: rxForm.askway === 0 }"></text>在线问诊
              </view>
              <view class="ask-radio" :class="{ on: rxForm.askway === 1 }" @click="rxForm.askway = 1">
                <text class="ask-dot" :class="{ on: rxForm.askway === 1 }"></text>视频问诊
              </view>
            </view>
            <view class="ask-row">
              <text class="ask-label">是否复诊：</text>
              <view class="ask-radio" :class="{ on: rxForm.fvisit === 1 }" @click="rxForm.fvisit = 1">
                <text class="ask-dot" :class="{ on: rxForm.fvisit === 1 }"></text>是
              </view>
              <view class="ask-radio" :class="{ on: rxForm.fvisit === 0 }" @click="rxForm.fvisit = 0">
                <text class="ask-dot" :class="{ on: rxForm.fvisit === 0 }"></text>否
              </view>
            </view>
          </view>

          <view class="rx-submit-row">
            <view class="rx-submit" :class="{ disabled: rxSaving }" @click="submitRx">{{ rxSaving ? '提交中…' : '提交申请' }}</view>
          </view>
        </view>

        <!-- 系统分类标签选择弹层（主诉 / 过敏史） -->
        <view class="goods-mask" v-if="dictPanel" @click="closeDict">
          <view class="goods-panel dict-panel" @click.stop>
            <view class="gp-head">
              <text class="gp-title">选择{{ dictCategory }}</text>
              <text class="gp-close" @click="closeDict">关闭</text>
            </view>
            <view class="dict-selected">
              <text class="dict-sel-label">已选中：</text>
              <text class="dict-sel-value">{{ dictPicked.length ? (dictPicked.join('，') + '（' + dictPicked.length + '/' + dictMax + '）') : '暂无选择' }}</text>
            </view>
            <view class="dict-group">
              <text class="dict-group-title">常见{{ dictCategory }}（系统分类）</text>
              <view class="dict-tags">
                <text class="dict-tag" v-for="(t, i) in dictList" :key="i"
                      :class="{ on: dictPicked.indexOf(t) >= 0 }" @click="toggleDict(t)">{{ t }}</text>
              </view>
            </view>
            <view class="dict-foot">
              <view class="dict-cancel" @click="closeDict">取消</view>
              <view class="dict-ok" @click="confirmDict">确认选择</view>
            </view>
          </view>
        </view>

        <!-- 常用药品选择弹层（历史处方高频） -->
        <view class="goods-mask" v-if="commonPanel" @click="closeCommonGoods">
          <view class="goods-panel common-panel" @click.stop>
            <view class="gp-head">
              <text class="gp-title">常用药品（历史处方高频）</text>
              <text class="gp-close" @click="closeCommonGoods">关闭</text>
            </view>
            <view class="gp-search">
              <input class="gp-input" v-model="commonKw" placeholder="输入名称/助记码筛选" @input="onCommonInput" confirm-type="search" />
              <view class="gp-search-btn" @click="searchCommon(1)">查询</view>
            </view>
            <scroll-view class="gp-list" scroll-y>
              <view v-if="commonLoading" class="gp-empty">加载中…</view>
              <view v-else-if="commonList.length === 0" class="gp-empty">暂无常用药品</view>
              <view class="gp-item" v-for="(g, i) in commonList" :key="i" @click="pickCommon(i)">
                <view class="gp-item-l">
                  <text class="gp-name">{{ g['名称'] }}</text>
                  <text class="gp-spec">{{ g['规格'] }} · {{ g['单位'] }} · {{ g['成分类别'] }}</text>
                </view>
                <text class="gp-add">选择</text>
              </view>
            </scroll-view>
            <view class="gd-pager">
              <text class="gd-btn" :class="{ disabled: commonPage <= 1 }" @click="commonGo(commonPage - 1)">上一页</text>
              <text class="gd-info">第 {{ commonPage }}/{{ commonPages }} 页 · 共 {{ commonTotal }} 条</text>
              <text class="gd-btn" :class="{ disabled: commonPage >= commonPages }" @click="commonGo(commonPage + 1)">下一页</text>
            </view>
          </view>
        </view>

        <!-- 视图3：本地管理·员工管理（b_userv，仅本机构、仅修改） -->
        <view class="doctor-manage" v-else-if="currentView === 'employeeManage'">
          <view class="rx-card">
            <view class="dm-toolbar">
              <view class="dm-search-wrap">
                <input class="rx-input dm-search" v-model="empKw" placeholder="姓名/查询条件" @confirm="loadEmployees" />
                <text v-if="empKw" class="dm-search-clear" @click="clearEmpKw">×</text>
              </view>
              <view class="dm-btn" @click="loadEmployees">查询</view>
            </view>
            <scroll-view class="dm-table-wrap" scroll-x>
              <view class="dm-table">
                <view class="dm-tr dm-th">
                  <text class="dm-td" v-for="c in empCols" :key="c.key">{{ c.label }}</text>
                  <text class="dm-td dm-op">操作</text>
                </view>
                <view class="dm-tr" v-for="(r, i) in empList" :key="i" @dblclick="openEmpEdit(r)">
                  <text class="dm-td" v-for="c in empCols" :key="c.key">
                    <image v-if="c.key === '签名' && r['签名']" class="emp-sign-thumb" :src="r['签名']" mode="aspectFit"></image>
                    <text v-else>{{ empCell(r, c.key) }}</text>
                  </text>
                  <text class="dm-td dm-op" @click.stop="openEmpEdit(r)" @dblclick.stop>编辑</text>
                </view>
              </view>
            </scroll-view>
            <view v-if="!empLoading && empList.length === 0" class="rx-empty">暂无员工档案</view>
          </view>
        </view>

        <!-- 视图：本地管理·会员管理（b_memberv，仅本机构） -->
        <view class="doctor-manage" v-else-if="currentView === 'memberManage'">
          <view class="rx-card">
            <view class="dm-toolbar">
              <view class="dm-search-wrap">
                <input class="rx-input dm-search" v-model="memberKw" placeholder="姓名/手机号/查询条件" @confirm="loadMembers" />
                <text v-if="memberKw" class="dm-search-clear" @click="clearMemberKw">×</text>
              </view>
              <view class="dm-btn" @click="loadMembers">查询</view>
            </view>
            <scroll-view class="dm-table-wrap" scroll-x>
              <view class="dm-table">
                <view class="dm-tr dm-th">
                  <text class="dm-td" v-for="c in memberCols" :key="c.key">{{ c.label }}</text>
                  <text class="dm-td dm-op">操作</text>
                </view>
                <view class="dm-tr" v-for="(r, i) in memberList" :key="i" @dblclick="openMemberEdit(r)">
                  <text class="dm-td" v-for="c in memberCols" :key="c.key" :title="memberCell(r, c.key)">{{ memberCell(r, c.key) }}</text>
                  <text class="dm-td dm-op" @click.stop="openMemberEdit(r)" @dblclick.stop>编辑</text>
                </view>
              </view>
            </scroll-view>
            <view v-if="!memberLoading && memberList.length === 0" class="rx-empty">暂无会员档案</view>
          </view>
        </view>

        <!-- 视图4：审方管理·处方管理（b_rxv，默认筛选待医师审核） -->
        <view class="doctor-manage" v-else-if="currentView === 'rxManage'">
          <view class="rx-card">
            <view class="dm-toolbar">
              <input class="rx-input dm-search" v-model="rxManageKw" placeholder="姓名/查询条件" @confirm="loadRxManage" />
              <view class="dm-btn" @click="loadRxManage">查询</view>
            </view>
            <view class="rx-row inline rxm-status-row">
              <view class="rx-radio sm dot" v-for="st in rxStatusTabs" :key="st"
                :class="{ on: rxManageStatus === st }" @click="pickRxStatus(st)">
                <text class="rx-dot" :class="{ on: rxManageStatus === st }"></text>{{ st }}
              </view>
            </view>
            <scroll-view class="dm-table-wrap" scroll-x>
              <view class="rxm-list">
                <view class="rxm-tr rxm-th">
                  <text class="rxm-td" v-for="c in rxmColumns" :key="c.key" :class="'col-' + c.cls">{{ c.label }}</text>
                  <text class="rxm-td col-op col-op-multi">操作</text>
                </view>
                <view class="rxm-tr" v-for="(r, i) in rxManageList" :key="i">
                  <view class="rxm-td" v-for="c in rxmColumns" :key="c.key" :class="'col-' + c.cls" :title="rxmCell(r, c.key)">
                    <image v-if="c.key === '在线问诊'" class="rxm-chat-icon" :class="{ off: !rxmHasChat(r) }" src="/static/chat-icon.png" mode="aspectFit" @click.stop="openRxmChatLog(r)"></image>
                    <text v-else>{{ rxmCell(r, c.key) }}</text>
                  </view>
                  <view class="rxm-td col-op col-op-multi">
                    <text class="rxm-op-link" @click="openRxChat(r, 'online')">在线问诊</text>
                    <text class="rxm-op-link" @click="rxmOpTip('视频问诊')">视频问诊</text>
                    <text v-if="rxManageMode === 'audit'" class="rxm-op-link" @click="rxmOpTip('通过')">通过</text>
                    <text v-if="rxManageMode === 'audit'" class="rxm-op-link" @click="rxmOpTip('驳回')">驳回</text>
                    <text class="rxm-op-link" @click="openRxmDetail(r)">详情</text>
                  </view>
                </view>
              </view>
            </scroll-view>
            <view v-if="!rxManageLoading && rxManageList.length === 0" class="rx-empty">暂无处方数据</view>
          </view>
        </view>

        <!-- 视图5：审方管理·医师管理（b_doctorv / save_b_doctor，无 orgno） -->
        <view class="doctor-manage" v-else-if="currentView === 'doctorManage'">
          <view class="rx-card">
            <view class="dm-toolbar">
              <view class="dm-search-wrap">
                <input class="rx-input dm-search" v-model="docKw" placeholder="姓名/助记码/手机/身份证号" @confirm="loadDoctors" />
                <text v-if="docKw" class="dm-search-clear" @click="clearDocKw">×</text>
              </view>
              <view class="dm-btn" @click="loadDoctors">查询</view>
              <view class="dm-btn primary" @click="openDoctorEdit(null)">新增医师</view>
            </view>
            <scroll-view class="dm-table-wrap" scroll-x>
              <view class="dm-table">
                <view class="dm-tr dm-th">
                  <text class="dm-td" v-for="c in docCols" :key="c.key">{{ c.label }}</text>
                  <text class="dm-td dm-op">操作</text>
                </view>
                <view class="dm-tr" v-for="(r, i) in doctorList" :key="i" @dblclick="openDoctorEdit(r)">
                  <text class="dm-td" v-for="c in docCols" :key="c.key">{{ docCell(r, c.key) }}</text>
                  <text class="dm-td dm-op" @click.stop="openDoctorEdit(r)" @dblclick.stop>编辑</text>
                </view>
              </view>
            </scroll-view>
            <view v-if="!doctorsLoading && doctorList.length === 0" class="rx-empty">暂无医师档案</view>
          </view>
        </view>

        <!-- 医师新增/编辑弹层 -->
        <view class="goods-mask" v-if="doctorPanel" @click="closeDoctorEdit">
          <view class="goods-panel doctor-panel" @click.stop>
            <view class="gp-head">
              <text class="gp-title">{{ docForm.no ? '编辑医师' : '新增医师' }}</text>
              <text class="gp-close x-close" @click="closeDoctorEdit">×</text>
            </view>
            <scroll-view class="dp-body" scroll-y>
              <view class="dp-grid">
                <view class="dp-row">
                  <view class="dp-field"><text class="dp-label">姓名</text><input class="rx-input" :focus="docNameFocus" v-model="docForm.name" /></view>
                  <view class="dp-field"><text class="dp-label">性别</text>
                    <view class="rx-row inline">
                      <view class="rx-radio sm dot" :class="{ on: Number(docForm.sex) === 1 }" @click="docForm.sex = 1"><text class="rx-dot" :class="{ on: Number(docForm.sex) === 1 }"></text>男</view>
                      <view class="rx-radio sm dot" :class="{ on: Number(docForm.sex) === 2 }" @click="docForm.sex = 2"><text class="rx-dot" :class="{ on: Number(docForm.sex) === 2 }"></text>女</view>
                    </view>
                  </view>
                </view>
                <view class="dp-row">
                  <view class="dp-field"><text class="dp-label">身份证号</text><input class="rx-input" v-model="docForm.idno" /></view>
                  <view class="dp-field"><text class="dp-label">住址</text><input class="rx-input" v-model="docForm.addr" /></view>
                </view>
                <view class="dp-row">
                  <view class="dp-field"><text class="dp-label">手机</text><input class="rx-input" v-model="docForm.ph" /></view>
                  <view class="dp-field"><text class="dp-label">密码</text><input class="rx-input" v-model="docForm.pwd" /></view>
                </view>
                <view class="dp-row">
                  <view class="dp-field full"><text class="dp-label">岗位</text>
                    <view class="rx-row inline">
                      <view class="rx-radio sm dot" :class="{ on: docForm.pst === '医生' }" @click="docForm.pst = '医生'"><text class="rx-dot" :class="{ on: docForm.pst === '医生' }"></text>医生</view>
                      <view class="rx-radio sm dot" :class="{ on: docForm.pst === '调配' }" @click="docForm.pst = '调配'"><text class="rx-dot" :class="{ on: docForm.pst === '调配' }"></text>调配</view>
                    </view>
                  </view>
                </view>
                <view class="dp-field full"><text class="dp-label">简介</text><textarea class="dp-textarea" v-model="docForm.intro" /></view>
                <view class="dp-row dp-img-row">
                  <view class="dp-field"><text class="dp-label">照片</text>
                    <view class="dp-upload" @click="chooseDoctorImg('headimgurl')">
                      <image v-if="docForm.headimgurl" class="dp-upload-img" :src="docForm.headimgurl" mode="aspectFill"></image>
                      <text v-else class="dp-upload-plus">+</text>
                    </view>
                  </view>
                  <view class="dp-field"><text class="dp-label">资格证书</text>
                    <view class="dp-upload" @click="chooseDoctorImg('zgcerturl')">
                      <image v-if="docForm.zgcerturl" class="dp-upload-img" :src="docForm.zgcerturl" mode="aspectFill"></image>
                      <text v-else class="dp-upload-plus">+</text>
                    </view>
                  </view>
                  <view class="dp-field"><text class="dp-label">执业证书</text>
                    <view class="dp-upload" @click="chooseDoctorImg('zycerturl')">
                      <image v-if="docForm.zycerturl" class="dp-upload-img" :src="docForm.zycerturl" mode="aspectFill"></image>
                      <text v-else class="dp-upload-plus">+</text>
                    </view>
                  </view>
                </view>
                <view class="dp-row">
                  <view class="dp-field full"><text class="dp-label">手写签名</text>
                    <view class="dp-upload" @click="openSignPad">
                      <image v-if="docForm.signimgurl" class="dp-upload-img" :src="docForm.signimgurl" mode="aspectFit"></image>
                      <text v-else class="dp-upload-plus">+</text>
                    </view>
                  </view>
                </view>
                <view class="dp-row">
                  <view class="dp-field"><text class="dp-label">注册机构</text><input class="rx-input" v-model="docForm.regplace" /></view>
                  <view class="dp-field"><text class="dp-label">禁用</text>
                    <view class="rx-row inline">
                      <view class="rx-radio sm dot" :class="{ on: docForm.fbd === 0 }" @click="docForm.fbd = 0"><text class="rx-dot" :class="{ on: docForm.fbd === 0 }"></text>否</view>
                      <view class="rx-radio sm dot" :class="{ on: docForm.fbd === 1 }" @click="docForm.fbd = 1"><text class="rx-dot" :class="{ on: docForm.fbd === 1 }"></text>是</view>
                    </view>
                  </view>
                </view>
                <view class="dp-field full"><text class="dp-label">备注</text><input class="rx-input" v-model="docForm.memo" /></view>
                <block v-if="docForm.no">
                  <view class="dp-row">
                    <view class="dp-field"><text class="dp-label">建档时间</text><text class="dp-val">{{ formatDocTime(docForm.mdate) }}</text></view>
                    <view class="dp-field"><text class="dp-label">修改时间</text><text class="dp-val">{{ formatDocTime(docForm.modifydate) }}</text></view>
                  </view>
                  <view class="dp-row">
                    <view class="dp-field"><text class="dp-label">建档人</text><text class="dp-val">{{ docForm.makerno }}</text></view>
                    <view class="dp-field"><text class="dp-label">修改人</text><text class="dp-val">{{ docForm.modifierno }}</text></view>
                  </view>
                </block>
              </view>
            </scroll-view>
            <view class="dict-foot">
              <view class="dict-cancel" @click="closeDoctorEdit">取消</view>
              <view class="dict-ok" @click="submitDoctor">保存</view>
            </view>
          </view>
        </view>

        <!-- 员工编辑弹层（仅修改） -->
        <view class="goods-mask" v-if="empPanel" @click="closeEmpEdit">
          <view class="goods-panel doctor-panel" @click.stop>
            <view class="gp-head">
              <text class="gp-title">编辑员工</text>
              <text class="gp-close x-close" @click="closeEmpEdit">×</text>
            </view>
            <scroll-view class="dp-body" scroll-y>
              <view class="dp-grid">
                <view class="dp-row">
                  <view class="dp-field"><text class="dp-label">编号</text><text class="dp-val">{{ empForm.empno }}</text></view>
                  <view class="dp-field"><text class="dp-label">姓名</text><input class="rx-input" :focus="empNameFocus" v-model="empForm.name" /></view>
                </view>
                <view class="dp-row">
                  <view class="dp-field"><text class="dp-label">性别</text>
                    <view class="rx-row inline">
                      <view class="rx-radio sm dot" :class="{ on: Number(empForm.sex) === 1 }" @click="empForm.sex = 1"><text class="rx-dot" :class="{ on: Number(empForm.sex) === 1 }"></text>男</view>
                      <view class="rx-radio sm dot" :class="{ on: Number(empForm.sex) === 2 }" @click="empForm.sex = 2"><text class="rx-dot" :class="{ on: Number(empForm.sex) === 2 }"></text>女</view>
                    </view>
                  </view>
                  <view class="dp-field"><text class="dp-label">手机</text><input class="rx-input" v-model="empForm.ph" /></view>
                </view>
                <view class="dp-row">
                  <view class="dp-field"><text class="dp-label">身份证号</text><input class="rx-input" v-model="empForm.idno" /></view>
                  <view class="dp-field"><text class="dp-label">岗位</text>
                    <picker mode="selector" :range="empPostNames" :value="empPostIndex" @change="onEmpPostChange" class="dm-emp-picker">
                      <view class="rx-input emp-picker-val">{{ empPostNames[empPostIndex] || '—' }}</view>
                    </picker>
                  </view>
                </view>
                <view class="dp-row">
                  <view class="dp-field full"><text class="dp-label">手写签名</text>
                    <view class="dp-upload" @click="openEmpSignPad">
                      <image v-if="empForm.makerimg" class="dp-upload-img" :src="empForm.makerimg" mode="aspectFit"></image>
                      <text v-else class="dp-upload-plus">+</text>
                    </view>
                  </view>
                </view>
                <view class="dp-row">
                  <view class="dp-field full"><text class="dp-label">备注</text><input class="rx-input" v-model="empForm.memo" /></view>
                </view>
                <view class="dp-row">
                  <view class="dp-field"><text class="dp-label">系统码</text><text class="dp-val">{{ empForm.syscode }}</text></view>
                </view>
              </view>
            </scroll-view>
            <view class="dict-foot">
              <view class="dict-cancel" @click="closeEmpEdit">取消</view>
              <view class="dict-ok" @click="submitEmp">保存</view>
            </view>
          </view>
        </view>

        <!-- 会员编辑弹层（仅修改） -->
        <view class="goods-mask" v-if="memberPanel" @click="closeMemberEdit">
          <view class="goods-panel doctor-panel" @click.stop>
            <view class="gp-head">
              <text class="gp-title">编辑会员</text>
              <text class="gp-close x-close" @click="closeMemberEdit">×</text>
            </view>
            <scroll-view class="dp-body" scroll-y>
              <view class="dp-grid">
                <view class="dp-row">
                  <view class="dp-field"><text class="dp-label">姓名</text><input class="rx-input" :focus="memberNameFocus" v-model="memberForm.name" /></view>
                  <view class="dp-field"><text class="dp-label">性别</text>
                    <view class="rx-row inline">
                      <view class="rx-radio sm dot" :class="{ on: Number(memberForm.sex) === 1 }" @click="memberForm.sex = 1"><text class="rx-dot" :class="{ on: Number(memberForm.sex) === 1 }"></text>男</view>
                      <view class="rx-radio sm dot" :class="{ on: Number(memberForm.sex) === 2 }" @click="memberForm.sex = 2"><text class="rx-dot" :class="{ on: Number(memberForm.sex) === 2 }"></text>女</view>
                    </view>
                  </view>
                </view>
                <view class="dp-row">
                  <view class="dp-field"><text class="dp-label">年龄</text><input class="rx-input" v-model="memberForm.age" /></view>
                  <view class="dp-field"><text class="dp-label">证件号</text><input class="rx-input" v-model="memberForm.idno" /></view>
                </view>
                <view class="dp-row">
                  <view class="dp-field"><text class="dp-label">手机号</text><input class="rx-input" v-model="memberForm.ph" /></view>
                  <view class="dp-field"><text class="dp-label">地址</text><input class="rx-input" v-model="memberForm.addr" /></view>
                </view>
              </view>
            </scroll-view>
            <view class="dict-foot">
              <view class="dict-cancel" @click="closeMemberEdit">取消</view>
              <view class="dict-ok" @click="submitMember">保存</view>
            </view>
          </view>
        </view>

        <!-- 员工手写签名弹层 -->
        <view class="goods-mask" id="empSignPad" v-if="empSignPad" @click="closeEmpSignPad">
          <view class="goods-panel doctor-panel" @click.stop>
            <view class="gp-head">
              <text class="gp-title">手写签名</text>
              <text class="gp-close x-close" @click="closeEmpSignPad">×</text>
            </view>
            <view class="sign-wrap">
              <canvas canvas-id="empSignCanvas" id="empSignCanvas" class="sign-canvas"></canvas>
            </view>
            <view class="sign-tip">请在此区域按住鼠标手写签名</view>
            <view class="dict-foot">
              <view class="dict-cancel" @click="clearEmpSignPad">清除</view>
              <view class="dict-ok" @click="confirmEmpSignPad">确认签名</view>
            </view>
          </view>
        </view>

        <!-- 医师手写签名弹层 -->
        <view class="goods-mask" id="doctorSignPad" v-if="docSignShow" @click="closeSignPad">
          <view class="goods-panel doctor-panel" @click.stop>
            <view class="gp-head">
              <text class="gp-title">手写签名</text>
              <text class="gp-close x-close" @click="closeSignPad">×</text>
            </view>
            <view class="sign-wrap">
              <canvas ref="signCanvas" canvas-id="doctorSignCanvas" id="doctorSignCanvas" class="sign-canvas"></canvas>
            </view>
            <view class="sign-tip">请在此区域按住鼠标或手指手写签名</view>
            <view class="dict-foot">
              <view class="dict-cancel" @click="clearSignPad">清除</view>
              <view class="dict-ok" @click="confirmSignPad">确认签名</view>
            </view>
          </view>
        </view>

        <!-- 处方详情左侧抽屉（基本信息 + 处方笺） -->
        <view class="goods-mask rxm-drawer-mask" v-if="rxmDetail" @click="closeRxmDetail">
          <view class="rxm-drawer" @click.stop>
            <canvas canvas-id="rxPaperCanvas" id="rxPaperCanvas" class="rxd-paper-canvas" width="750" height="1180"></canvas>
            <view class="gp-head">
              <text class="gp-title">处方详情</text>
              <text class="gp-close x-close" @click="closeRxmDetail">×</text>
            </view>
            <scroll-view class="rxm-drawer-body" scroll-y>
              <view class="rxd-sec-title">基本信息</view>
              <view class="rxd-grid">
                <view class="rxd-row" v-for="(row, ri) in rxmDetailRows" :key="ri">
                  <view class="rxd-cell" v-for="(cell, ci) in row" :key="ci">
                    <text class="rxd-label">{{ cell.label }}</text>
                    <text class="rxd-val">{{ cell.value }}</text>
                  </view>
                </view>
              </view>
              <view class="rxd-sec-title">处方笺</view>
              <view class="rxd-paper">
                <image v-if="rxmPaperImg" class="rxd-paper-img" :src="rxmPaperImg" mode="widthFix"></image>
                <text v-else class="rxd-paper-tip">{{ rxmPaperLoading ? '处方图片生成中...' : '暂无处方图片' }}</text>
              </view>
              <view class="rxd-paper-foot">
                <view class="rxd-refresh-btn" @click="loadRxmPaper()">刷新处方图片</view>
              </view>
            </scroll-view>
          </view>
        </view>

        <!-- 在线问诊聊天窗（双端同步，聊天记录写入 b_rx.chatlog） -->
        <view class="goods-mask" v-if="chatShow" @click="closeRxChat">
          <view class="chat-panel" @click.stop>
            <view class="gp-head">
              <text class="gp-title">在线问诊</text>
              <text class="gp-close x-close" @click="closeRxChat">×</text>
            </view>
            <scroll-view class="chat-body" scroll-y :scroll-into-view="'chatMsg' + (chatMessages.length - 1)">
              <view class="chat-msg" v-for="(m, i) in chatMessages" :key="i" :id="'chatMsg' + i"
                :class="m.role === 'patient' ? 'chat-right' : 'chat-left'">
                <image class="chat-avatar" :src="m.role === 'patient' ? '/static/icon-patient.png' : '/static/icon-doctor.png'" mode="aspectFit"></image>
                <view class="chat-bubble" :class="'chat-' + m.type">
                  <text v-if="m.type === 'text'">{{ m.text }}</text>
                  <text v-else-if="m.type === 'card'" class="chat-card-text">{{ m.text }}</text>
                  <image v-else-if="m.type === 'image'" class="chat-rx-img" :src="m.url" mode="widthFix"></image>
                </view>
              </view>
            </scroll-view>
            <view class="chat-foot">
              <block v-if="chatSts === 1 && !isDoctor">
                <view class="chat-answer" @click="sendRxChatReply('是')">是</view>
                <view class="chat-answer" @click="sendRxChatReply('否')">否</view>
              </block>
              <text v-else class="chat-tip">{{ chatSts === 2 ? '问诊已完成，聊天记录已写入本条处方' : (chatSts === 1 ? '等待患者回复…' : '暂无问诊记录') }}</text>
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
import { getNums, getChart, getExpire, getRxGoods, getRxOpts, getCommonGoods, saveRx, getRxDetail, getDict, getMember, getRxManage, getDoctors, saveDoctor, getEmployees, saveEmployee, getMembers, saveMember, startRxChat, getRxChat, replyRxChat } from '@/common/api'
import { getUser, getToken, clearAuth } from '@/common/auth'
import { BASE_URL } from '@/common/config'

/** 回填取值：null/undefined 归一为空串 */
function sVal(v) { return v === null || v === undefined ? '' : String(v) }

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
        { name: '本地管理', icon: '▤', children: ['药品申请', '药品管理', '药方管理', '病例管理', '门店管理', '员工管理', '会员管理', '历史处方列表', '作废处方列表', '推送列表', '下载管理', '设置'] },
        { name: '审方管理', icon: '☑', children: ['处方管理', '医师管理'] }
      ],
      error: '',
      expireNoticeApi: '',
      // 内容视图：home=工作台统计，rxApply=处方申请，rxManage=处方管理，doctorManage=医师管理
      currentView: 'home',
      // 审方管理·处方管理（b_rxv 全部列顺序，默认筛选待医师审核）
      rxManageKw: '',
      rxManageMode: 'user',
      chatShow: false,
      chatNo: '',
      chatSts: 0,
      chatMessages: [],
      chatTimer: null,
      chatWatch: null,
      rxManageStatus: '待医师审核',
      rxStatusTabs: ['待医师审核', '待药师审核', '已审核', '已驳回', '全部'],
      rxManageList: [],
      rxManageLoading: false,
      rxmDetail: null,
      rxmDrugItems: [],
      rxmPaperImg: '',
      rxmPaperLoading: false,
      rxmColumns: [
        { key: '机构', label: '来源门店', cls: 'org' },
        { key: '处方类型', label: '处方类型', cls: 'type' },
        { key: '患者信息', label: '患者信息', cls: 'patient' },
        { key: '主诉', label: '主诉', cls: 'complaint' },
        { key: '诊断', label: '诊断', cls: 'diag' },
        { key: '医师', label: '医生', cls: 'doctor' },
        { key: '药师', label: '审方药师', cls: 'pharmacist' },
        { key: '药品类型', label: '药品类型', cls: 'drugtype' },
        { key: '药品信息', label: '药品信息', cls: 'drug' },
        { key: '在线问诊', label: '在线问诊', cls: 'chat' },
        { key: '状态', label: '状态', cls: 'status' },
        { key: '开方日期', label: '开方时间', cls: 'date' }
      ],
      rxManageCols: [
        '编号', '状态', '机构系统码', '机构', '处方类型', '调配', '开方日期', '开方时间',
        '药师', '药师审批时间', '医师', '医师通过日期', '医师通过时间', '药品类型', '是否六岁以上',
        '姓名', '性别', '年龄', '月份', '体重', '证件类型', '证件号', '监护人姓名', '监护人证件类型',
        '监护人证件号', '监护人手机号', '地址', '主诉', '过敏史', '总金额', '备注', 'imgurl',
        '问诊方式', '咨询方式', '复诊', '诊断', '驳回原因', '打印状态', 'makerimg', 'passerimg',
        'doctorimg', '药品信息', 'py', 'allpy', '系统码', '查询条件'
      ],
      // 审方管理·医师管理（b_doctorv / save_b_doctor，无 orgno）
      docKw: '',
      doctorList: [],
      doctorsLoading: false,
      doctorPanel: false,
      docNameFocus: false,
      docSignShow: false,
      signDrawing: false,
      signHasDraw: false,
      signCtx: null,
      signLast: null,
      signRect: null,
      signMouseBound: false,
      // 本地管理·会员管理（b_memberv / save_b_member，仅本机构、仅修改）
      memberKw: '',
      memberList: [],
      memberLoading: false,
      memberPanel: false,
      memberNameFocus: false,
      memberForm: { no: '', name: '', sex: 1, age: '', idno: '', ph: '', addr: '' },
      memberCols: [
        { key: '姓名', label: '姓名' }, { key: '性别', label: '性别' }, { key: '年龄', label: '年龄' },
        { key: '身份证号', label: '证件号' }, { key: '手机', label: '手机号' }, { key: '地址', label: '地址' }
      ],
      // 本地管理·员工管理（b_userv / b_user / save_b_user，仅本机构、仅修改）
      empKw: '',
      empList: [],
      empPosts: [],
      empLoading: false,
      empPanel: false,
      empNameFocus: false,
      empForm: { no: '', name: '', sex: 1, ph: '', idno: '', pstno: '', makerimg: '', memo: '', syscode: '', empno: '' },
      empPostIndex: 0,
      empSignPad: false,
      empSignCtx: null,
      empSignLast: null,
      empSignDrawing: false,
      empSignHasDraw: false,
      empSignRect: null,
      empSignMouseBound: false,
      empCols: [
        { key: '编号', label: '编号' }, { key: '姓名', label: '姓名' }, { key: '性别', label: '性别' },
        { key: '手机', label: '手机' }, { key: '身份证号', label: '身份证号' }, { key: '岗位', label: '岗位' },
        { key: '签名', label: '签名' }, { key: '备注', label: '备注' }, { key: '系统码', label: '系统码' }
      ],
      docCols: [
        { key: '编号', label: '编号' }, { key: '姓名', label: '姓名' }, { key: '性别', label: '性别' },
        { key: '身份证号', label: '身份证号' }, { key: '住址', label: '住址' }, { key: '手机', label: '手机' },
        { key: '岗位', label: '岗位' }, { key: '注册机构', label: '注册机构' }, { key: '禁用', label: '禁用' },
        { key: '助记码', label: '助记码' }
      ],
      docForm: { no: 0, name: '', sex: 1, idno: '', addr: '', ph: '', pwd: '', pst: '', intro: '', headimgurl: '', zgcerturl: '', zycerturl: '', signimgurl: '', regplace: '', fbd: 0, memo: '', mdate: '', modifydate: '', makerno: '', modifierno: '' },
      // 处方申请-患者信息（对应 save_b_rx 的 bill 参数）
      rxForm: {
        preType: 1,       // 药品类型：1 西/中成药 2 中药 -> msort
        six: 1,           // 1 6岁及以上（默认） 0 6岁以下 -> save_b_rx.six
        name: '', sex: 1, oldyear: '', oldmth: '', wht: '',
        idsort: 1, idno: '', guardian: '', guardianidsort: 0, guardianidno: '', guardianph: '',
        addr: '', tell: '', allergy: '无过敏史', total: '', memo: '', imgurl: '',
        askway: 0, fvisit: 1, diag: ''
      },
      // 处方申请-药品明细
      rxItems: [],
      // 上传病历图片（[{imgurl,imgname}]，提交后写入 b_rx_pic，no 关联 b_rx.no）
      medicalPics: [],
      // 药品输入下拉（条码/名称/助记码，支持翻页）
      goodsKw: '',
      goodsDropShow: false,
      goodsList: [],
      goodsLoading: false,
      goodsPage: 1,
      goodsSize: 10,
      goodsTotal: 0,
      goodsTimer: null,
      goodsCloseTimer: null,
      goodsFocused: false,
      // 常用药品弹层（历史处方高频）
      commonPanel: false,
      commonKw: '',
      commonList: [],
      commonLoading: false,
      commonPage: 1,
      commonSize: 20,
      commonTotal: 0,
      commonTimer: null,
      // 药品明细下拉选项：由后端 /opts 从 b_rxgoodsv 真实取值动态加载，不写死
      unitOpts: [],
      wayOpts: [],
      doseOpts: [],
      routeOpts: [],
      rxSaving: false,
      // 姓名输入自动下拉
      nameDropShow: false,
      nameList: [],
      nameLoading: false,
      nameTimer: null,
      nameCloseTimer: null,
      nameFocused: false,
      // 系统分类标签弹层（主诉 / 过敏史）
      dictPanel: false,
      dictCategory: '主诉',
      dictList: [],
      dictPicked: [],
      dictMax: 5
    }
  },
  computed: {
    /** 处方详情左侧抽屉：按截图顺序的两列基本信息 */
    rxmDetailRows() {
      const r = this.rxmDetail || {}
      const nz = (k) => {
        const v = r[k]
        const s = v === null || v === undefined ? '' : String(v).trim()
        return s === '' ? '--' : s
      }
      let sex = nz('性别')
      if (sex === '1') sex = '男'
      else if (sex === '2') sex = '女'
      let age = nz('年龄')
      if (age !== '--' && age.indexOf('岁') < 0) age += '岁'
      if (Number(r['月份']) > 0) age += ' | ' + nz('月份') + '月'
      const created = [nz('开方日期'), nz('开方时间')].filter((x) => x !== '--').join(' ')
      const pairs = [
        ['姓名：', nz('姓名')], ['处方状态：', nz('状态')],
        ['年龄：', age], ['编号：', nz('编号')],
        ['性别：', sex], ['创建时间：', created],
        ['证件号：', nz('证件号')], ['医院名称：', nz('机构')],
        ['手机号：', nz('监护人手机号')], ['处方类型：', nz('处方类型')],
        ['地址：', nz('地址')], ['咨询方式：', nz('咨询方式')],
        ['主诉：', nz('主诉')], ['处方医生：', nz('医师')],
        ['诊断：', nz('诊断')], ['药师：', nz('药师')],
        ['过敏史：', nz('过敏史')], ['病历信息：', nz('imgurl') !== '--' ? '已上传' : '--']
      ]
      const rows = []
      for (let i = 0; i < pairs.length; i += 2) {
        rows.push([{ label: pairs[i][0], value: pairs[i][1] }, { label: pairs[i + 1][0], value: pairs[i + 1][1] }])
      }
      return rows
    },
    goodsPages() { return Math.max(1, Math.ceil(this.goodsTotal / this.goodsSize)) },
    commonPages() { return Math.max(1, Math.ceil(this.commonTotal / this.commonSize)) },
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
    /** 两套登录体系：后端 loginType=doctor 为医师，旧登录态按无 orgno 兜底判定 */
    isDoctor() {
      const u = getUser() || {}
      if (u.loginType) return u.loginType === 'doctor'
      const org = String(u['机构系统码'] || u['机构编号'] || '').trim()
      return !org || Number(org) === 0
    },
    /** 普通用户隐藏整个审方管理组；医师仅显示审方管理（处方管理、医师管理） */
    visibleMenuGroups() {
      return this.menuGroups
        .map((g, gi) => ({ g, gi }))
        .filter((item) => this.isDoctor ? item.g.name === '审方管理' : item.g.name !== '审方管理')
    },
    /** 登录后自动展开当前体系的第一个主菜单 */
    firstMenuGroupIndex() {
      const list = this.visibleMenuGroups
      return list.length ? list[0].gi : -1
    },
    empPostNames() {
      return (this.empPosts || []).map((p) => p.text)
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
    if (this.isDoctor) {
      this.logged = true
      this.activeKey = 'workbench'
      this.openGroup = this.firstMenuGroupIndex
      this.activeSub = '3-0'
      this.rxManageMode = 'audit'
      this.currentView = 'rxManage'
      this.loadRxManage()
      return
    }
    getNums().then((res) => {
      this.nums = res.data || {}
      this.logged = true
      this.openGroup = this.firstMenuGroupIndex
      this.loadRxOpts()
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
      if (this.isDoctor) {
        this.openGroup = this.firstMenuGroupIndex
        this.activeSub = '3-1'
        this.currentView = 'doctorManage'
        this.loadDoctors()
        return
      }
      this.openGroup = this.firstMenuGroupIndex
      this.activeSub = ''
      this.currentView = 'home'
      getNums().then((res) => {
        this.nums = res.data || {}
        this.loadRxOpts()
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
    clickSub(gi, ci, child) {
      this.activeSub = gi + '-' + ci
      if (gi === 0 && ci === 0) {
        this.currentView = 'rxApply'
      } else if (gi === 0 && ci === 3) {
        // 处方列表暂未构建，停留首页并提示（后续模块实现）
        this.currentView = 'home'
        uni.showToast({ icon: 'none', title: '处方列表模块构建中' })
      } else if (gi === 2 && ci === 5) {
        // 本地管理(组2) -> 员工管理
        this.currentView = 'employeeManage'
        this.loadEmployees()
      } else if (gi === 2 && ci === 6) {
        // 本地管理(组2) -> 会员管理
        this.currentView = 'memberManage'
        this.loadMembers()
      } else if (gi === 3 && ci === 0) {
        // 医师：审方管理(组3)->处方管理，b_rxv 全量，操作列含在线问诊/视频问诊/通过/驳回/详情
        this.rxManageMode = 'audit'
        this.currentView = 'rxManage'
        this.loadRxManage()
      } else if (child === '处方管理') {
        // 普通用户：电子处方(组0)->处方管理，仅本 orgno，操作列仅详情
        this.rxManageMode = 'user'
        this.currentView = 'rxManage'
        this.loadRxManage()
      } else if (gi === 3 && (ci === 1 || child === '医师管理')) {
        // 审方管理(组3) -> 医师管理
        this.currentView = 'doctorManage'
        this.loadDoctors()
      } else {
        this.currentView = 'home'
      }
    },
    clickChangePwd() {
      this.activeSub = ''
      this.currentView = 'home'
      uni.showToast({ icon: 'none', title: '修改密码模块构建中' })
    },
    /* ====== 审方管理·处方管理（b_rxv） ====== */
    pickRxStatus(st) {
      this.rxManageStatus = st
      this.loadRxManage()
    },
    rxmCell(row, key) {
      const txt = (k) => {
        const v = row[k]
        return v === null || v === undefined ? '' : String(v).trim()
      }
      if (key === '患者信息') {
        const name = txt('姓名')
        const sex = txt('性别')
        const age = txt('年龄') ? txt('年龄') + '岁' : (txt('月份') ? txt('月份') + '个月' : '')
        return [name, [sex, age].filter(Boolean).join('，')].filter(Boolean).join('\n')
      }
      const v = txt(key)
      if (key === '在线问诊') return ''
      if (key === '药品类型' && v) return v.indexOf('处方') >= 0 ? v : v + '处方'
      if (key === '药品信息' && v) {
        return v.split(',').map((p) => p.replace(/\s+/g, ' ').trim()).filter(Boolean).join('\n') || '--'
      }
      return v || '--'
    },
    /** 本地生成处方笺图片（知生堂互联网医院，按处方笺原版式） */
    loadRxmPaper() {
      if (!this.rxmDetail) return
      this.$nextTick(() => {
        const c = document.querySelector('#rxPaperCanvas canvas') || document.querySelector('#rxPaperCanvas')
        if (!c || typeof c.getContext !== 'function') { this.rxmPaperImg = ''; this.rxmPaperLoading = false; return }
        try {
          paintRxPaper(c, this.rxmDetail, this.rxmDrugItems)
          this.rxmPaperImg = c.toDataURL('image/png')
        } catch (e) {
          console.error('处方笺生成失败：', e)
          this.rxmPaperImg = ''
        }
        this.rxmPaperLoading = false
      })
    },
    openRxmDetail(row) {
      this.rxmDetail = row
      const no = String((row && row['编号']) || '')
      this.rxmDrugItems = rxFallbackDrugs(row && row['药品信息'])
      this.loadRxmPaper()
      if (no) {
        getRxDetail(no).then((res) => {
          if (!this.rxmDetail || String(this.rxmDetail['编号']) !== no) return
          if (res.code === 200 && Array.isArray(res.data) && res.data.length) {
            this.rxmDrugItems = res.data
            this.loadRxmPaper()
          }
        }).catch(() => {})
      }
    },
    rxmOpTip(name) { uni.showToast({ icon: 'none', title: name + '模块构建中' }) },
    rxmHasChat(row) { return !!String((row && row['问诊内容']) || '').trim() },
    openRxmChatLog(row) {
      const no = String((row && row['编号']) || '')
      if (!no) return
      let msgs = []
      try { msgs = JSON.parse(String(row['问诊内容'] || '[]')) } catch (e) {}
      if (!Array.isArray(msgs)) msgs = []
      this.chatNo = no
      this.chatMessages = msgs
      this.chatSts = msgs.length ? 2 : 0
      getRxChat({ no }).then((res) => {
        if (res.code === 200 && res.data && res.data.messages && res.data.messages.length) {
          this.chatSts = Number(res.data.chatsts || 0)
          this.chatMessages = res.data.messages
        }
      }).catch(() => {})
      this.chatShow = true
      if (this.chatSts === 1) this.startChatPoll()
    },
    closeRxmDetail() { this.rxmDetail = null; this.rxmPaperImg = ''; this.rxmPaperLoading = false },
    loadRxManage() {
      this.rxManageLoading = true
      getRxManage({
        kw: this.rxManageKw,
        status: this.rxManageStatus === '全部' ? '' : this.rxManageStatus
      }).then((res) => {
        this.rxManageLoading = false
        if (res.code === 200) {
          this.rxManageList = res.data || []
          this.startChatWatch()
        } else uni.showToast({ icon: 'none', title: res.msg || '获取处方失败' })
      }).catch((err) => { this.rxManageLoading = false; this.handleAuthError(err) })
    },
    /* ====== 在线问诊（双端同步，记录存 b_rx.chatlog） ====== */
    startChatWatch() {
      if (this.chatWatch) return
      this.chatWatch = setInterval(() => {
        if (this.currentView !== 'rxManage' || !this.logged) {
          clearInterval(this.chatWatch); this.chatWatch = null; return
        }
        if (this.chatShow) {
          this.pollRxChat()
        } else {
          getRxChat({}).then((res) => {
            if (res.code === 200 && res.data && Number(res.data.chatsts) === 1) {
              this.chatNo = res.data.no
              this.chatSts = 1
              this.chatMessages = res.data.messages || []
              this.chatShow = true
              this.startChatPoll()
            }
          }).catch(() => {})
        }
      }, 2500)
    },
    startChatPoll() {
      if (this.chatTimer) clearInterval(this.chatTimer)
      this.chatTimer = setInterval(() => this.pollRxChat(), 2000)
    },
    pollRxChat() {
      if (!this.chatNo) return
      getRxChat({ no: this.chatNo }).then((res) => {
        if (res.code === 200 && res.data && res.data.messages && res.data.messages.length) {
          this.chatSts = Number(res.data.chatsts || 0)
          this.chatMessages = res.data.messages
          if (this.chatSts !== 1 && this.chatTimer) {
            clearInterval(this.chatTimer); this.chatTimer = null
          }
        }
      }).catch(() => {})
    },
    openRxChat(row) {
      const no = String(row['编号'] || '')
      if (!no) return
      const fn = this.isDoctor ? startRxChat({ no }) : getRxChat({ no })
      fn.then((res) => {
        if (res.code !== 200) { uni.showToast({ icon: 'none', title: res.msg || '打开问诊失败' }); return }
        const d = res.data || {}
        if (!this.isDoctor && (!d.messages || d.messages.length === 0)) {
          uni.showToast({ icon: 'none', title: '医生尚未发起在线问诊' }); return
        }
        this.chatNo = no
        this.chatSts = Number(d.chatsts || 0)
        this.chatMessages = d.messages || []
        this.chatShow = true
        if (this.chatSts === 1) this.startChatPoll()
      }).catch((err) => this.handleAuthError(err))
    },
    sendRxChatReply(answer) {
      if (!this.chatNo) return
      replyRxChat({ no: this.chatNo, answer }).then((res) => {
        if (res.code === 200 && res.data) {
          this.chatSts = Number(res.data.chatsts || 0)
          this.chatMessages = res.data.messages || []
          if (this.chatSts !== 1 && this.chatTimer) {
            clearInterval(this.chatTimer); this.chatTimer = null
          }
        } else uni.showToast({ icon: 'none', title: res.msg || '回复失败' })
      }).catch((err) => this.handleAuthError(err))
    },
    closeRxChat() {
      this.chatShow = false
      if (this.chatTimer) { clearInterval(this.chatTimer); this.chatTimer = null }
    },
    /* ====== 审方管理·医师管理 ====== */
    docCell(row, key) {
      const v = row[key]
      if (v === null || v === undefined) return ''
      if (key === '编号') {
        const n = Number(v)
        return Number.isFinite(n) && n > 0 ? String(n).padStart(4, '0') : String(v)
      }
      if (key === '禁用') return v === true || v === 1 || v === 'true' || v === '√' ? '是' : '否'
      return String(v)
    },
    clearDocKw() { this.docKw = ''; this.loadDoctors() },
    loadDoctors() {
      this.doctorsLoading = true
      getDoctors({ kw: this.docKw }).then((res) => {
        this.doctorsLoading = false
        if (res.code === 200) this.doctorList = res.data || []
        else uni.showToast({ icon: 'none', title: res.msg || '获取医师失败' })
      }).catch((err) => { this.doctorsLoading = false; this.handleAuthError(err) })
    },
    /** 医师档案时间统一显示为 yyyy-mm-dd hh:mm:ss */
    formatDocTime(v) {
      if (!v) return ''
      const m = String(v).trim().match(/^(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2}:\d{2})/)
      return m ? m[1] + ' ' + m[2] : String(v)
    },
    openDoctorEdit(row) {
      if (row) {
        const b = (v) => (v === true || v === 1 || v === 'true' || v === '√') ? 1 : 0
        this.docForm = {
          no: row['编号'] || 0,
          name: row['姓名'] || '',
          sex: Number(row['性别']) === 2 ? 2 : 1,
          idno: row['身份证号'] || '',
          addr: row['住址'] || '',
          ph: row['手机'] || '',
          pwd: row['密码'] || '',
          pst: row['岗位'] || '',
          intro: row['简介'] || '',
          headimgurl: row['照片'] || '',
          zgcerturl: row['资格证书'] || '',
          zycerturl: row['执业证书'] || '',
          signimgurl: row['签名'] || '',
          regplace: row['注册机构'] || '',
          fbd: b(row['禁用']),
          memo: '',
          mdate: row['建档时间'] || '',
          modifydate: row['修改时间'] || '',
          makerno: row['建档人'] || '',
          modifierno: row['修改人'] || ''
        }
      } else {
        this.docForm = { no: 0, name: '', sex: 1, idno: '', addr: '', ph: '', pwd: '', pst: '', intro: '', headimgurl: '', zgcerturl: '', zycerturl: '', signimgurl: '', regplace: '', fbd: 0, memo: '', mdate: '', modifydate: '', makerno: '', modifierno: '' }
      }
      this.docNameFocus = false
      this.doctorPanel = true
      this.$nextTick(() => { this.docNameFocus = true })
    },
    closeDoctorEdit() { this.doctorPanel = false; this.docNameFocus = false },
    uploadDoctorImg(path, key, form) {
      const target = form || this.docForm
      const u = getUser() || {}
      let orgno = String(u['机构系统码'] || u['机构编号'] || '').replace(/^0+(?=\d)/, '')
      if (!orgno) orgno = '3'
      uni.showLoading({ title: '上传中' })
      // H5 签名 blob 直接走标准 fetch 上传，避免 uni.uploadFile 对 blob 路径的兼容问题
      if (typeof path === 'string' && path.indexOf('blob:') === 0) {
        fetch(path).then((r) => r.blob()).then((blob) => {
          const fd = new FormData()
          fd.append('file', blob, 'sign.png')
          fd.append('orgno', orgno)
          return fetch(BASE_URL + '/school/appUploadPhoto', { method: 'POST', body: fd }).then((r) => r.json())
        }).then((body) => {
          if (body && body.code === 200 && body.data && body.data.imgurl) {
            target[key] = body.data.imgurl
            uni.showToast({ title: '上传成功', icon: 'none' })
          } else {
            uni.showToast({ title: (body && body.msg) || '上传失败', icon: 'none' })
          }
        }).catch(() => uni.showToast({ title: '上传失败', icon: 'none' }))
          .finally(() => uni.hideLoading())
        return
      }
      uni.uploadFile({
        url: BASE_URL + '/school/appUploadPhoto',
        filePath: path,
        name: 'file',
        formData: { orgno },
        success: (up) => {
          let body = {}
          try { body = JSON.parse(up.data) } catch (e) {}
          if (body.code === 200 && body.data && body.data.imgurl) {
            target[key] = body.data.imgurl
            uni.showToast({ title: '上传成功', icon: 'none' })
          } else {
            uni.showToast({ title: body.msg || '上传失败', icon: 'none' })
          }
        },
        fail: () => uni.showToast({ title: '上传失败', icon: 'none' }),
        complete: () => uni.hideLoading()
      })
    },
    chooseDoctorImg(key) {
      uni.chooseImage({
        count: 1,
        success: (res) => {
          const path = res.tempFilePaths && res.tempFilePaths[0]
          if (path) this.uploadDoctorImg(path, key)
        }
      })
    },
    /* ====== 本地管理·员工管理（b_userv，仅本机构、仅修改） ====== */
    empCell(row, key) {
      const v = row[key]
      return v === null || v === undefined || String(v).trim() === '' ? '--' : String(v)
    },
    clearEmpKw() { this.empKw = ''; this.loadEmployees() },
    loadEmployees() {
      this.empLoading = true
      getEmployees({ kw: this.empKw }).then((res) => {
        this.empLoading = false
        if (res.code === 200) {
          this.empList = res.data || []
          this.empPosts = res.posts || []
        } else uni.showToast({ icon: 'none', title: res.msg || '获取员工失败' })
      }).catch((err) => {
        this.empLoading = false
        if (err && err.code === 401) this.toLogin()
        else uni.showToast({ icon: 'none', title: (err && err.msg) || '获取员工失败' })
      })
    },
    openEmpEdit(row) {
      const posts = this.empPosts || []
      let idx = posts.findIndex((p) => String(p.text) === String(row['岗位'] || ''))
      if (idx < 0) idx = 0
      this.empPostIndex = idx
      this.empForm = {
        no: row['系统码'] || '',
        empno: row['编号'] || '',
        syscode: row['系统码'] || '',
        name: row['姓名'] || '',
        sex: Number(row['性别']) === 2 ? 2 : 1,
        ph: row['手机'] || '',
        idno: row['身份证号'] || '',
        pstno: posts[idx] ? posts[idx].value : '',
        makerimg: row['签名'] || '',
        memo: row['备注'] || ''
      }
      this.empNameFocus = false
      this.empPanel = true
      this.$nextTick(() => { this.empNameFocus = true })
    },
    closeEmpEdit() { this.empPanel = false; this.empNameFocus = false },
    onEmpPostChange(e) {
      this.empPostIndex = Number(e.detail.value) || 0
      const p = this.empPosts[this.empPostIndex]
      this.empForm.pstno = p ? p.value : ''
    },
    submitEmp() {
      const f = this.empForm
      if (!String(f.name || '').trim()) { uni.showToast({ icon: 'none', title: '请填写姓名' }); return }
      if (!String(f.ph || '').trim()) { uni.showToast({ icon: 'none', title: '请填写手机' }); return }
      saveEmployee({
        no: f.no, name: f.name, sex: f.sex, ph: f.ph, idno: f.idno,
        pstno: f.pstno, makerimg: f.makerimg, memo: f.memo
      }).then((res) => {
        if (res.code === 200) {
          this.closeEmpEdit()
          uni.showToast({ icon: 'none', title: '保存成功' })
          this.loadEmployees()
        } else uni.showToast({ icon: 'none', title: res.msg || '保存失败' })
      }).catch((err) => {
        if (err && err.code === 401) this.toLogin()
        else uni.showToast({ icon: 'none', title: (err && err.msg) || '保存失败' })
      })
    },
    /* ====== 本地管理·会员管理（b_memberv / save_b_member） ====== */
    memberAge(row) {
      const v = row && row['出生日期']
      if (!v) return '--'
      const m = String(v).match(/^(\d{4})/)
      if (!m) return '--'
      const year = Number(m[1])
      const now = new Date().getFullYear()
      if (year <= 1900 || year > now) return '--'
      return String(now - year)
    },
    memberCell(row, key) {
      if (key === '年龄') return this.memberAge(row)
      const v = row[key]
      return v === null || v === undefined || String(v).trim() === '' ? '--' : String(v).trim()
    },
    clearMemberKw() { this.memberKw = ''; this.loadMembers() },
    loadMembers() {
      this.memberLoading = true
      getMembers({ kw: this.memberKw }).then((res) => {
        this.memberLoading = false
        if (res.code === 200) this.memberList = res.data || []
        else uni.showToast({ icon: 'none', title: res.msg || '获取会员失败' })
      }).catch((err) => {
        this.memberLoading = false
        if (err && err.code === 401) this.toLogin()
        else uni.showToast({ icon: 'none', title: (err && err.msg) || '获取会员失败' })
      })
    },
    openMemberEdit(row) {
      const age = this.memberAge(row)
      this.memberForm = {
        no: row['系统码'] || '',
        name: row['姓名'] || '',
        sex: row['性别'] === '男' ? 1 : row['性别'] === '女' ? 2 : 0,
        age: age === '--' ? '' : age,
        idno: row['身份证号'] || '',
        ph: row['手机'] || '',
        addr: row['地址'] || ''
      }
      this.memberNameFocus = false
      this.memberPanel = true
      this.$nextTick(() => { this.memberNameFocus = true })
    },
    closeMemberEdit() { this.memberPanel = false; this.memberNameFocus = false },
    submitMember() {
      const f = this.memberForm
      if (!String(f.name || '').trim()) { uni.showToast({ icon: 'none', title: '请填写姓名' }); return }
      if (!String(f.ph || '').trim()) { uni.showToast({ icon: 'none', title: '请填写手机号' }); return }
      let birth = '1900-01-01'
      if (String(f.age || '').trim() && /^\d{1,3}$/.test(String(f.age).trim())) {
        const age = Number(String(f.age).trim())
        if (age > 0 && age < 120) birth = (new Date().getFullYear() - age) + '-01-01'
      }
      saveMember({
        no: f.no, name: f.name, sex: f.sex, birth, idno: f.idno, ph: f.ph, addr: f.addr
      }).then((res) => {
        if (res.code === 200) {
          this.closeMemberEdit()
          uni.showToast({ icon: 'none', title: '保存成功' })
          this.loadMembers()
        } else uni.showToast({ icon: 'none', title: res.msg || '保存失败' })
      }).catch((err) => {
        if (err && err.code === 401) this.toLogin()
        else uni.showToast({ icon: 'none', title: (err && err.msg) || '保存失败' })
      })
    },
    /* 员工手写签名（电脑 H5：类选择器定位 + 全局鼠标 + uni 画布，与医师一致） */
    findEmpSignRect() {
      const el = document.querySelector('#empSignPad canvas.sign-canvas') || document.querySelector('#empSignPad .sign-canvas')
      if (!el) return null
      const r = el.getBoundingClientRect()
      return r && r.width > 0 && r.height > 0 ? r : null
    },
    findEmpSignCanvas() {
      return document.querySelector('#empSignPad canvas.sign-canvas') || document.querySelector('#empSignPad canvas')
    },
    openEmpSignPad() {
      this.empSignPad = true
      this.empSignHasDraw = false
      this.empSignCtx = uni.createCanvasContext('empSignCanvas', this)
      this.empSignCtx.setStrokeStyle('#1a1a1a')
      this.empSignCtx.setLineWidth(6)
      this.empSignCtx.setLineCap('round')
      this.empSignCtx.setLineJoin('round')
      const locate = () => {
        const r = this.findEmpSignRect()
        if (r) {
          this.empSignRect = r
          this.bindGlobalEmpSignMouse()
        } else {
          setTimeout(locate, 100)
        }
      }
      this.$nextTick(locate)
    },
    bindGlobalEmpSignMouse() {
      if (this.empSignMouseBound) return
      this.empSignMouseBound = true
      document.addEventListener('mousedown', (e) => this.onEmpSignMouseDown(e))
      document.addEventListener('mousemove', (e) => this.onEmpSignMouseMove(e))
      document.addEventListener('mouseup', () => { this.empSignDrawing = false })
    },
    onEmpSignMouseDown(e) {
      if (!this.empSignPad) return
      const r = this.empSignRect || this.findEmpSignRect()
      if (!r || e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return
      e.preventDefault()
      if (window.getSelection) window.getSelection().removeAllRanges()
      this.empSignDraw({ x: e.clientX - r.left, y: e.clientY - r.top }, true)
    },
    onEmpSignMouseMove(e) {
      if (!this.empSignPad || !this.empSignDrawing) return
      const r = this.empSignRect || this.findEmpSignRect()
      if (!r) return
      e.preventDefault()
      this.empSignDraw({ x: e.clientX - r.left, y: e.clientY - r.top }, false)
    },
    empSignDraw(p, isStart) {
      if (!this.empSignCtx) return
      if (isStart) {
        this.empSignDrawing = true; this.empSignHasDraw = true; this.empSignLast = p
        this.empSignCtx.beginPath()
        this.empSignCtx.moveTo(p.x, p.y)
        this.empSignCtx.lineTo(p.x + 0.1, p.y + 0.1)
      } else {
        this.empSignCtx.beginPath()
        this.empSignCtx.moveTo(this.empSignLast.x, this.empSignLast.y)
        this.empSignCtx.lineTo(p.x, p.y)
        this.empSignLast = p
      }
      this.empSignCtx.stroke()
      this.empSignCtx.draw(true)
    },
    closeEmpSignPad() { this.empSignPad = false; this.empSignDrawing = false },
    clearEmpSignPad() {
      if (!this.empSignCtx) return
      this.empSignCtx.clearRect(0, 0, 2000, 1000)
      this.empSignCtx.draw(true)
      this.empSignHasDraw = false
    },
    confirmEmpSignPad() {
      if (!this.empSignHasDraw) { uni.showToast({ icon: 'none', title: '请先手写签名' }); return }
      // H5 优先直接取真实 canvas 导出（避开 uni 组件 id 改写导致导出失败）
      const c = this.findEmpSignCanvas()
      if (c && typeof c.toDataURL === 'function') {
        try {
          const dataUrl = c.toDataURL('image/png')
          const arr = dataUrl.split(','), mime = arr[0].match(/:(.*?);/)[1]
          const bin = atob(arr[1])
          const u8 = new Uint8Array(bin.length)
          for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i)
          const url = URL.createObjectURL(new Blob([u8], { type: mime }))
          this.uploadDoctorImg(url, 'makerimg', this.empForm)
          this.closeEmpSignPad()
          return
        } catch (err) {
          console.error('员工签名导出失败：', err)
        }
      }
      uni.canvasToTempFilePath({
        canvasId: 'empSignCanvas',
        success: (res) => {
          if (res.tempFilePath) {
            this.uploadDoctorImg(res.tempFilePath, 'makerimg', this.empForm)
            this.closeEmpSignPad()
          }
        },
        fail: () => uni.showToast({ icon: 'none', title: '签名生成失败' })
      }, this)
    },
    /* ====== 医师手写签名（电脑 H5：类选择器定位 + 全局鼠标 + uni 画布） ====== */
    findSignRect() {
      const el = document.querySelector('#doctorSignPad .sign-canvas') || document.querySelector('canvas.sign-canvas')
      if (!el) return null
      const r = el.getBoundingClientRect()
      return r && r.width > 0 && r.height > 0 ? r : null
    },
    openSignPad() {
      this.docSignShow = true
      this.signHasDraw = false
      this.signCtx = uni.createCanvasContext('doctorSignCanvas', this)
      this.signCtx.setStrokeStyle('#1a1a1a')
      this.signCtx.setLineWidth(6)
      this.signCtx.setLineCap('round')
      this.signCtx.setLineJoin('round')
      const locate = () => {
        const r = this.findSignRect()
        if (r) {
          this.signRect = r
          this.bindGlobalSignMouse()
        } else {
          setTimeout(locate, 100)
        }
      }
      this.$nextTick(locate)
    },
    bindGlobalSignMouse() {
      if (this.signMouseBound) return
      this.signMouseBound = true
      document.addEventListener('mousedown', (e) => this.onSignMouseDown(e))
      document.addEventListener('mousemove', (e) => this.onSignMouseMove(e))
      document.addEventListener('mouseup', () => { this.signDrawing = false })
    },
    onSignMouseDown(e) {
      if (!this.docSignShow) return
      const r = this.signRect || this.findSignRect()
      if (!r || e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return
      e.preventDefault()
      if (window.getSelection) window.getSelection().removeAllRanges()
      this.signDraw({ x: e.clientX - r.left, y: e.clientY - r.top }, true)
    },
    onSignMouseMove(e) {
      if (!this.docSignShow || !this.signDrawing) return
      const r = this.signRect || this.findSignRect()
      if (!r) return
      e.preventDefault()
      this.signDraw({ x: e.clientX - r.left, y: e.clientY - r.top }, false)
    },
    signDraw(p, isStart) {
      if (!this.signCtx) return
      if (isStart) {
        this.signDrawing = true
        this.signHasDraw = true
        this.signLast = p
        this.signCtx.beginPath()
        this.signCtx.moveTo(p.x, p.y)
        this.signCtx.lineTo(p.x + 0.1, p.y + 0.1)
      } else {
        this.signCtx.beginPath()
        this.signCtx.moveTo(this.signLast.x, this.signLast.y)
        this.signCtx.lineTo(p.x, p.y)
        this.signLast = p
      }
      this.signCtx.stroke()
      this.signCtx.draw(true)
    },
    closeSignPad() { this.docSignShow = false; this.signDrawing = false },
    clearSignPad() {
      if (!this.signCtx) return
      this.signCtx.clearRect(0, 0, 2000, 1000)
      this.signCtx.draw(true)
      this.signHasDraw = false
    },
    confirmSignPad() {
      if (!this.signHasDraw) { uni.showToast({ icon: 'none', title: '请先手写签名' }); return }
      // H5 优先直接取真实 canvas 导出（避开 uni 组件 id 改写导致导出失败）
      const c = document.querySelector('#doctorSignPad canvas.sign-canvas') || document.querySelector('#doctorSignPad .sign-canvas')
      if (c && typeof c.toDataURL === 'function') {
        try {
          const dataUrl = c.toDataURL('image/png')
          const arr = dataUrl.split(','), mime = arr[0].match(/:(.*?);/)[1]
          const bin = atob(arr[1])
          const u8 = new Uint8Array(bin.length)
          for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i)
          const url = URL.createObjectURL(new Blob([u8], { type: mime }))
          this.uploadDoctorImg(url, 'signimgurl')
          this.closeSignPad()
          return
        } catch (err) {
          console.error('签名导出失败：', err)
        }
      }
      uni.canvasToTempFilePath({
        canvasId: 'doctorSignCanvas',
        success: (res) => {
          if (res.tempFilePath) {
            this.uploadDoctorImg(res.tempFilePath, 'signimgurl')
            this.closeSignPad()
          }
        },
        fail: () => uni.showToast({ icon: 'none', title: '签名生成失败' })
      }, this)
    },
    submitDoctor() {
      const f = this.docForm
      const req = [['name', '请填写姓名'], ['idno', '请填写身份证号'], ['ph', '请填写手机'], ['pwd', '请填写密码'], ['pst', '请选择岗位']]
      for (const [key, tip] of req) {
        if (!f[key] || !String(f[key]).trim()) {
          uni.showToast({ icon: 'none', title: tip }); return
        }
      }
      saveDoctor({
        no: f.no, name: f.name, py: '', sex: f.sex, idno: f.idno, addr: f.addr, ph: f.ph,
        pwd: f.pwd, pst: f.pst, intro: f.intro, headimgurl: f.headimgurl, zgcerturl: f.zgcerturl,
        zycerturl: f.zycerturl, signimgurl: f.signimgurl, regplace: f.regplace, fbd: f.fbd, memo: f.memo
      }).then((res) => {
        if (res.code === 200) {
          this.closeDoctorEdit()
          uni.showToast({ icon: 'none', title: '保存成功' })
          this.loadDoctors()
        } else {
          uni.showToast({ icon: 'none', title: res.msg || '保存失败' })
        }
      }).catch((err) => this.handleAuthError(err))
    },
    /* ====== 处方申请 ====== */
    /** 切换 6岁及以上 / 6岁以下：清空不适用字段，过敏史保留默认 */
    switchAge(six) {
      if (this.rxForm.six === six) return
      this.rxForm.six = six
      this.rxForm.oldyear = ''
      this.rxForm.oldmth = ''
      this.rxForm.wht = ''
      this.rxForm.guardian = ''
      this.rxForm.guardianidsort = 0
      this.rxForm.guardianidno = ''
      this.rxForm.guardianph = ''
      this.rxForm.tell = ''
    },
    /** 姓名框获得焦点：取消关闭、展开列表（空输入查默认列表） */
    onNameFocus() {
      this.nameFocused = true
      this.cancelNameClose()
      this.nameDropShow = true
      this.fetchName(sVal(this.rxForm.name).trim())
    },
    /** 姓名输入：防抖查询匹配患者，保持列表展开 */
    onNameInput(e) {
      const kw = (e && e.detail && e.detail.value !== undefined) ? e.detail.value : this.rxForm.name
      this.rxForm.name = kw
      this.nameFocused = true
      this.cancelNameClose()
      if (this.nameTimer) clearTimeout(this.nameTimer)
      const val = sVal(kw).trim()
      if (!val) {
        this.nameList = []
        return
      }
      this.nameTimer = setTimeout(() => this.fetchName(val), 300)
    },
    /** 姓名查询：拉取列表数据（不改显隐，显隐由 focus/blur 精确控制） */
    fetchName(kw) {
      this.nameLoading = true
      getMember({ keyword: kw }).then((res) => {
        if (!this.nameFocused) return
        this.nameList = res.data || []
        this.nameLoading = false
      }).catch((err) => { this.nameLoading = false; this.handleAuthError(err) })
    },
    /** 取消待执行的关闭定时器 */
    cancelNameClose() {
      if (this.nameCloseTimer) { clearTimeout(this.nameCloseTimer); this.nameCloseTimer = null }
    },
    /** 姓名输入框失焦：延迟关闭，留出点击列表项时间 */
    onNameBlur() {
      this.nameFocused = false
      if (this.nameTimer) clearTimeout(this.nameTimer)
      this.cancelNameClose()
      this.nameCloseTimer = setTimeout(() => {
        if (!this.nameFocused) this.nameDropShow = false
        this.nameCloseTimer = null
      }, 200)
    },
    /** 选中下拉中的患者记录回填表单（含 6 岁分段） */
    pickMember(m) {
      const f = this.rxForm
      f.name = m.name || ''
      f.sex = (m.sex === 0 || m.sex === '女') ? 0 : 1
      f.oldyear = sVal(m.oldyear)
      f.oldmth = sVal(m.oldmth)
      f.wht = sVal(m.wht)
      f.idno = sVal(m.idno)
      f.guardian = sVal(m.guardian)
      f.guardianidno = sVal(m.guardianidno)
      f.guardianph = sVal(m.guardianph)
      f.addr = sVal(m.addr)
      f.tell = sVal(m.tell)
      f.memo = sVal(m.memo)
      f.allergy = sVal(m.allergy) || '无过敏史'
      if (m.six === 0 || m.six === 1) f.six = Number(m.six)
      this.nameFocused = false
      this.cancelNameClose()
      this.nameDropShow = false
    },
    /** 打开系统分类标签弹层（主诉 / 过敏史），多选最多 5 项 */
    splitPicked(v) { return (v || '').split(/[,，、;；]/).map(s => s.trim()).filter(Boolean) },
    openDict(cat) {
      this.dictCategory = cat
      this.dictPicked = this.splitPicked(cat === '过敏史' ? this.rxForm.allergy : this.rxForm.memo)
      if (cat === '过敏史' && !this.dictPicked.length) this.dictPicked = ['无过敏史']
      this.dictList = []
      this.dictPanel = true
      getDict({ category: cat }).then((res) => {
        this.dictList = res.data || []
      }).catch((err) => this.handleAuthError(err))
    },
    /** 多选标签切换：超过 5 项提示；过敏史中"无过敏史"与具体项互斥 */
    toggleDict(t) {
      const idx = this.dictPicked.indexOf(t)
      if (idx >= 0) { this.dictPicked.splice(idx, 1); return }
      if (this.dictPicked.length >= this.dictMax) {
        uni.showToast({ title: '最多选择' + this.dictMax + '项', icon: 'none' })
        return
      }
      if (this.dictCategory === '过敏史') {
        if (t === '无过敏史') this.dictPicked = ['无过敏史']
        else {
          this.dictPicked = this.dictPicked.filter(x => x !== '无过敏史')
          this.dictPicked.push(t)
        }
      } else this.dictPicked.push(t)
    },
    closeDict() { this.dictPanel = false },
    confirmDict() {
      const v = this.dictPicked.join('，')
      if (this.dictCategory === '过敏史') this.rxForm.allergy = v || '无过敏史'
      else this.rxForm.memo = v
      this.dictPanel = false
    },
    /** 药品查询下拉：与姓名一致，输入条码/名称/助记码，支持翻页 */
    cancelGoodsClose() { if (this.goodsCloseTimer) { clearTimeout(this.goodsCloseTimer); this.goodsCloseTimer = null } },
    scheduleGoodsClose() {
      this.cancelGoodsClose()
      this.goodsCloseTimer = setTimeout(() => { if (!this.goodsFocused) this.goodsDropShow = false; this.goodsCloseTimer = null }, 200)
    },
    onGoodsFocus() {
      this.goodsFocused = true; this.cancelGoodsClose()
      this.goodsDropShow = true
      this.searchGoods(1)
    },
    onGoodsInput() {
      this.goodsFocused = true; this.cancelGoodsClose()
      if (this.goodsTimer) clearTimeout(this.goodsTimer)
      this.goodsTimer = setTimeout(() => this.searchGoods(1), 300)
    },
    onGoodsBlur() { this.goodsFocused = false; if (this.goodsTimer) clearTimeout(this.goodsTimer); this.scheduleGoodsClose() },
    /** 切换药品类型：清空关键词并重置列表，按新类型(西中成药/中药)刷新查询下拉与常用弹层 */
    setPreType(pt) {
      if (this.rxForm.preType === pt) return
      this.rxForm.preType = pt
      this.goodsKw = ''
      this.goodsList = []; this.goodsTotal = 0; this.goodsPage = 1
      if (this.goodsDropShow) this.searchGoods(1)
      if (this.commonPanel) { this.commonKw = ''; this.searchCommon(1) }
    },
    searchGoods(page) {
      this.goodsPage = page
      this.goodsLoading = true
      this.goodsDropShow = true
      getRxGoods({ keyword: (this.goodsKw || '').trim(), page: page, size: this.goodsSize, preType: this.rxForm.preType }).then((res) => {
        if (!this.goodsFocused) return
        const d = res.data || {}
        this.goodsList = d.list || []
        this.goodsTotal = Number(d.total) || 0
        this.goodsLoading = false
      }).catch((err) => { this.goodsLoading = false; this.handleAuthError(err) })
    },
    goodsGo(p) { if (p < 1 || p > this.goodsPages) return; this.searchGoods(p) },
    /** 加载药品明细下拉选项（后端从 b_rxgoodsv 真实取值 distinct） */
    loadRxOpts() {
      getRxOpts().then((res) => {
        const d = res.data || {}
        this.unitOpts = d['单位'] || []
        this.wayOpts = d['用法'] || []
        this.doseOpts = d['剂量单位'] || []
        this.routeOpts = d['给药途径'] || []
      }).catch((err) => this.handleAuthError(err))
    },
    firstOpt(arr, fallback) { return (arr && arr.length) ? arr[0] : (fallback || '') },
    /** 将药品对象加入处方明细（查询下拉与常用弹层共用） */
    /** 把功效文本拆成词数组（去掉逗号/顿号/分号/空格等分隔），去重保序 */
    splitEff(v) {
      return (v || '').split(/[,，、;；\s]+/).map(x => x.trim()).filter(Boolean)
        .filter((x, i, a) => a.indexOf(x) === i)
    },
    addGoodsObj(g) {
      const effWords = this.splitEff(g['功效'])
      this.rxItems.push({
        名称: g['名称'] || '', 规格: g['规格'] || '', 数量: 1,
        单位: g['单位'] || this.firstOpt(this.unitOpts, '盒'),
        用法: g['用法'] || this.firstOpt(this.wayOpts, '一日三次'), 用量: g['用量'] || 1,
        剂量单位: g['剂量单位'] || this.firstOpt(this.doseOpts, '片'),
        给药途径: g['给药途径'] || this.firstOpt(this.routeOpts, '口服'),
        用药天数: 2, 备注: '', 系统码: g['系统码'] || '', 功效: g['功效'] || '',
        功效词: effWords, 功效选: [], 诊断输入: ''
      })
    },
    /** 功效标签多选切换：默认全不选，手工点击选中，最多 5 项 */
    toggleEff(idx, w) {
      const it = this.rxItems[idx]
      if (!it) return
      if (!it.功效选) this.$set(it, '功效选', [])
      const p = it.功效选.indexOf(w)
      if (p >= 0) { it.功效选.splice(p, 1); return }
      if (it.功效选.length >= 5) {
        uni.showToast({ title: '最多选择5项', icon: 'none' })
        return
      }
      it.功效选.push(w)
    },
    /** 手工补充诊断关键词：回车/失焦把输入词加入标签并选中，最多 5 项 */
    addDiag(idx) {
      const it = this.rxItems[idx]
      if (!it) return
      const w = String(it.诊断输入 || '').trim()
      if (!w) return
      if (!it.功效词) this.$set(it, '功效词', [])
      if (!it.功效选) this.$set(it, '功效选', [])
      if (it.功效词.indexOf(w) < 0) it.功效词.push(w)
      if (it.功效选.indexOf(w) < 0) {
        if (it.功效选.length >= 5) {
          uni.showToast({ title: '最多选择5项', icon: 'none' })
          it.诊断输入 = ''
          return
        }
        it.功效选.push(w)
      }
      it.诊断输入 = ''
    },
    /** 汇总所有明细中手工选中的诊断关键词：去重保序，按 varchar(50) 字节上限安全截断 */
    collectDiag() {
      const words = []
      this.rxItems.forEach(it => {
        (it.功效选 || []).forEach(w => { if (w && words.indexOf(w) < 0) words.push(w) })
      })
      // b_rx.diag 为 varchar(500)（save_b_rx 的 @diag 参数同长），中文按 2 字节计，留 20 字节余量
      let result = ''
      let bytes = 0
      for (const w of words) {
        let wb = 0
        for (const ch of w) wb += ch.charCodeAt(0) > 255 ? 2 : 1
        const seg = result ? '，' + w : w
        const segBytes = result ? 2 + wb : wb
        if (bytes + segBytes > 480) break
        result += seg
        bytes += segBytes
      }
      return result
    },
    /** 选中一个药品加入处方明细 */
    addRxItem(g) {
      this.addGoodsObj(g)
      this.goodsFocused = false; this.cancelGoodsClose()
      this.goodsDropShow = false
      this.goodsKw = ''
    },
    /* ===== 常用药品弹层（历史处方高频） ===== */
    openCommonGoods() {
      this.commonPanel = true
      this.commonKw = ''
      this.searchCommon(1)
    },
    closeCommonGoods() { this.commonPanel = false },
    onCommonInput() {
      if (this.commonTimer) clearTimeout(this.commonTimer)
      this.commonTimer = setTimeout(() => this.searchCommon(1), 300)
    },
    searchCommon(page) {
      this.commonPage = page
      this.commonLoading = true
      getCommonGoods({ keyword: (this.commonKw || '').trim(), page: this.commonPage, size: this.commonSize, preType: this.rxForm.preType }).then((res) => {
        const d = res.data || {}
        this.commonList = d.list || []
        this.commonTotal = Number(d.total) || 0
        this.commonLoading = false
      }).catch((err) => { this.commonLoading = false; this.handleAuthError(err) })
    },
    commonGo(p) { if (p < 1 || p > this.commonPages) return; this.searchCommon(p) },
    pickCommon(i) {
      const g = this.commonList[i]
      if (!g) return
      this.addGoodsObj(g)
      this.closeCommonGoods()
    },
    /** 移除药品明细 */
    removeRxItem(idx) { this.rxItems.splice(idx, 1) },
    /** 提交处方申请：调用 save_b_rx */
    /** 选择并上传病历图片：复用 jsoft 现有 /wechat/school/appUploadPhoto，返回 imgurl 存 rxForm.imgurl */
    chooseMedicalImg() {
      const u = getUser() || {}
      let orgno = String(u['机构系统码'] || u['机构编号'] || '').replace(/^0+(?=\d)/, '')
      if (!orgno) orgno = '3'
      uni.chooseImage({
        count: 1,
        success: (res) => {
          const path = res.tempFilePaths && res.tempFilePaths[0]
          if (!path) return
          uni.showLoading({ title: '上传中' })
          uni.uploadFile({
            url: BASE_URL + '/school/appUploadPhoto',
            filePath: path,
            name: 'file',
            formData: { orgno },
            success: (up) => {
              let body = {}
              try { body = JSON.parse(up.data) } catch (e) {}
              if (body.code === 200 && body.data && body.data.imgurl) {
                // 单图控件：替换当前病历图片；保存时按 b_rx.no 写入 b_rx_pic
                this.medicalPics = [{ imgurl: body.data.imgurl, imgname: body.data.imgname || '' }]
                uni.showToast({ title: '上传成功', icon: 'none' })
              } else {
                uni.showToast({ title: body.msg || '上传失败', icon: 'none' })
              }
            },
            fail: () => uni.showToast({ title: '上传失败', icon: 'none' }),
            complete: () => uni.hideLoading()
          })
        }
      })
    },
    submitRx() {
      if (!this.rxForm.name || !String(this.rxForm.name).trim()) {
        uni.showToast({ icon: 'none', title: '请填写患者姓名' }); return
      }
      if (this.rxItems.length === 0) {
        uni.showToast({ icon: 'none', title: '请添加药品' }); return
      }
      this.rxSaving = true
      // msort 药品类型：1 西中成药 / 2 中药；six 是"是否6岁以上"(1/0)， sex 才是性别；askway=问诊方式；fvisit=复诊
      const bill = Object.assign({}, this.rxForm, {
        msort: Number(this.rxForm.preType) - 1,
        six: Number(this.rxForm.six),
        sex: Number(this.rxForm.sex),
        diag: this.collectDiag()
      })
      saveRx({ bill, items: this.rxItems, pics: this.medicalPics }).then((res) => {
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
      this.rxForm.six = 1; this.rxForm.preType = 1; this.rxForm.sex = 1
      this.rxForm.askway = 0; this.rxForm.fvisit = 1
      this.rxForm.name = ''; this.rxForm.oldyear = ''; this.rxForm.oldmth = ''; this.rxForm.wht = ''
      this.rxForm.guardian = ''; this.rxForm.guardianidno = ''; this.rxForm.guardianph = ''
      this.rxForm.tell = ''; this.rxForm.idno = ''; this.rxForm.addr = ''
      this.rxForm.allergy = '无过敏史'; this.rxForm.memo = ''; this.rxForm.imgurl = ''
      this.medicalPics = []
      this.nameDropShow = false; this.nameList = []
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

/** 药品信息兜底拆分（b_rxv.药品信息 → b_rxs 同形数组） */
function rxFallbackDrugs(text) {
  return String(text || '').split(',').map((x) => x.replace(/\s+/g, ' ').trim()).filter(Boolean).map((d) => {
    const m = d.match(/^(.*?)\s+(\d+(?:\.\d+)?)(盒|袋|板|瓶|支|片|粒|包|个|贴)?$/)
    return {
      name: m ? m[1] : d,
      std: '',
      num: m ? m[2] : '',
      unit: m ? (m[3] || '') : '',
      useway: '', usenum: '', useunit: '', useday: ''
    }
  })
}

/** 本地绘制知生堂互联网医院处方笺（750×1180，完全按参考处方笺版式） */
function paintRxPaper(canvas, r, items) {
  const W = 750, H = 1180
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')
  const row = r || {}
  const v = (k, def) => {
    const x = row[k]
    const s = x === null || x === undefined ? '' : String(x).trim()
    return s || def || ''
  }
  const g = (it, k) => {
    const x = it[k]
    return x === null || x === undefined ? '' : String(x).trim()
  }
  const txt = (t, x, y, size, align, bold, color, serif) => {
    ctx.save()
    ctx.font = (bold ? 'bold ' : '') + (size || 20) + 'px ' + (serif ? '"SimSun","Songti SC",serif' : '"Microsoft YaHei","PingFang SC",sans-serif')
    ctx.textAlign = align || 'left'
    ctx.textBaseline = 'alphabetic'
    ctx.fillStyle = color || '#111'
    ctx.fillText(String(t == null ? '' : t), x, y)
    ctx.restore()
  }
  const line = (x1, y1, x2, y2, color, width) => {
    ctx.save(); ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2)
    ctx.strokeStyle = color || '#111'; ctx.lineWidth = width || 1; ctx.stroke(); ctx.restore()
  }
  const underline = (x1, y, x2) => line(x1, y, x2, y, '#222', 1.5)
  const freqText = (d) => {
    const s = String(d == null ? '' : d).trim()
    const map = { '1': '一日一次', '2': '一日二次', '3': '一日三次', '4': '一日四次', qd: '一日一次', bid: '一日二次', tid: '一日三次', qid: '一日四次' }
    return map[s] || (s && /^\d+/.test(s) ? '一日' + s + '次' : s)
  }
  const sex0 = v('性别')
  const sex = sex0 === '1' ? '男' : sex0 === '2' ? '女' : sex0
  let age = v('年龄')
  if (age && age.indexOf('岁') < 0) age += '岁'
  if (Number(v('月份')) > 0) age += ' | ' + v('月份') + '月'
  const no = v('编号')
  const date = v('开方日期') || v('医师通过日期') || ''
  const L = 44, M = 388
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H)

  // 左上角：[普通处方] + 条形码 + 编号
  txt('[普通处方]', 170, 42, 18, 'center', false, '#111', true)
  const digits = (no + '0000000000000000000').slice(0, 19)
  let bx = 88
  for (let i = 0; i < digits.length && bx < 254; i++) {
    const d = Number(digits[i]) || 0
    const w = 2 + d % 3
    ctx.fillStyle = '#000'; ctx.fillRect(bx, 52, w, 62)
    bx += w + 2 + (d + 1) % 2
  }
  txt(no, 170, 138, 16, 'center', false, '#111')

  // 右上角：医院名称 + 处方笺
  txt('知生堂互联网医院', 525, 78, 32, 'center', true, '#111', true)
  txt('处方笺', 525, 122, 26, 'center', true, '#111', true)

  // 基本信息（按处方笺原版式）
  txt('编 号：', L, 190, 20, 'left', false, '#111', true); txt(no, 126, 190, 20, 'left', true, '#111'); underline(126, 197, 345)
  txt('日 期：', M, 190, 20, 'left', false, '#111', true); txt(date, 470, 190, 20, 'left', true, '#111'); underline(470, 197, 706)
  txt('姓 名：', L, 230, 20, 'left', false, '#111', true); txt(v('姓名'), 126, 230, 20, 'left', true, '#111'); underline(126, 237, 345)
  txt('性 别：', M, 230, 20, 'left', false, '#111', true); txt(sex, 470, 230, 20, 'left', true, '#111'); underline(470, 237, 706)
  txt('年 龄：', L, 270, 20, 'left', false, '#111', true); txt(age, 126, 270, 20, 'left', true, '#111'); underline(126, 277, 345)
  txt('科 室：', M, 270, 20, 'left', false, '#111', true); txt('全科', 470, 270, 20, 'left', true, '#111'); underline(470, 277, 706)
  txt('过敏史：', L, 310, 20, 'left', false, '#111', true); txt(v('过敏史', '无'), 126, 310, 20, 'left', true, '#111'); underline(126, 317, 706)
  txt('诊 断：', L, 350, 20, 'left', false, '#111', true); txt(v('诊断'), 126, 350, 20, 'left', true, '#111'); underline(126, 357, 706)
  line(44, 372, 706, 372, '#111', 2.5)

  // Rp 与药品明细：品名 | 规格 | ×数量；第二行 用法 / 剂量 / 频次
  txt('Rp:', 44, 422, 36, 'left', true, '#111', true)
  const drugs = (Array.isArray(items) && items.length ? items : rxFallbackDrugs(v('药品信息'))).slice(0, 5)
  const drugTop = 470, step = 92
  drugs.forEach((it, i) => {
    const y = drugTop + i * step
    const name = g(it, 'name'), std = g(it, 'std')
    const qty = g(it, 'num') + g(it, 'unit')
    txt(name, 55, y, 22, 'left', false, '#111', true)
    if (std) txt(std, 295, y, 22, 'left', false, '#111', true)
    if (qty) txt('×' + qty, 690, y, 22, 'right', false, '#111', true)
    const useway = g(it, 'useway')
    const dose = (g(it, 'usenum') + g(it, 'useunit')).trim()
    const freq = freqText(g(it, 'useday'))
    if (useway || dose || freq) {
      let ux = 295
      if (useway) { txt('用法：' + useway, ux, y + 36, 20, 'left', false, '#111', true); ux += 145 }
      if (dose) { txt(dose + '/次', ux, y + 36, 20, 'left', false, '#111', true) }
      if (freq) txt(freq, 690, y + 36, 20, 'right', false, '#111', true)
    }
  })
  const lineY = Math.max(560, drugTop + Math.max(1, drugs.length) * step + 8)
  line(44, lineY, 706, lineY, '#111', 2)
  txt('以下空白，修改无效！', 375, lineY + 40, 20, 'center', false, '#555', true)

  // 斜向水印
  ctx.save()
  ctx.translate(375, 700)
  ctx.rotate(-28 * Math.PI / 180)
  txt('仅限知生堂互联网医院使用', 0, -30, 28, 'center', false, 'rgba(130,130,130,0.11)', true)
  txt('知生堂互联网医院', 0, 40, 24, 'center', false, 'rgba(130,130,130,0.10)', true)
  ctx.restore()

  // 红色公章（压在底部分隔线上）
  const cx = 605, cy = 885, rad = 66
  ctx.save()
  ctx.strokeStyle = '#e1251b'; ctx.lineWidth = 3
  ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2); ctx.stroke()
  const chars = '知生堂互联网医院'
  for (let i = 0; i < chars.length; i++) {
    const a = Math.PI * 1.11 + (i / (chars.length - 1)) * (Math.PI * 0.78)
    ctx.save()
    ctx.translate(cx + Math.cos(a) * 52, cy + Math.sin(a) * 52)
    ctx.rotate(a - Math.PI * 1.5)
    txt(chars[i], 0, 0, 13, 'center', true, '#e1251b', true)
    ctx.restore()
  }
  ctx.beginPath()
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 5
    const rr = i % 2 === 0 ? 32 : 13
    const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y)
  }
  ctx.closePath(); ctx.fillStyle = '#e1251b'; ctx.fill()
  ctx.restore()

  // 医师/药师签名与调配
  line(44, 940, 706, 940, '#111', 2)
  const sign = (t, x, y) => {
    if (!t) return
    ctx.save()
    ctx.font = 'italic 26px "STKaiti","KaiTi","Kaiti SC",cursive'
    ctx.fillStyle = '#141414'
    ctx.fillText(t, x, y)
    ctx.restore()
  }
  txt('医生：', 44, 982, 21, 'left', false, '#111', true); txt(v('医师'), 112, 982, 21, 'left', false, '#111', true); sign(v('医师'), 172, 988)
  txt('审核药师：', 390, 982, 21, 'left', false, '#111', true); txt(v('药师'), 496, 982, 21, 'left', false, '#111', true); sign(v('药师'), 556, 988)
  txt('调配：', 44, 1024, 21, 'left', false, '#111', true); txt(v('调配'), 112, 1024, 21, 'left', false, '#111', true)
  txt('核对/发药：', 390, 1024, 21, 'left', false, '#111', true); txt(v('药师'), 510, 1024, 21, 'left', false, '#111', true); sign(v('药师'), 568, 1030)
  txt('金额：', 44, 1064, 21, 'left', false, '#111', true); txt(v('总金额'), 112, 1064, 21, 'left', false, '#111', true)
  txt('注:1.该处方笺3天内有效，若病情变化及时就诊；如超过7天用量为慢性病需要/请遵医嘱。', 44, 1102, 13, 'left', false, '#222', true)
  txt('2.仅限知生堂互联网医院使用。', 44, 1124, 13, 'left', false, '#222', true)
  txt('3.如有剩余药量请勿擅自使用，继续用药前须先咨询医生。', 44, 1146, 13, 'left', false, '#222', true)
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
.rx-field { width: calc((100% - 64rpx) / 3); display: flex; align-items: center; }
.rx-field.full { width: 100%; }
.rx-label { width: 200rpx; font-size: 26rpx; color: #4a463e; flex-shrink: 0; text-align: right; white-space: nowrap; }
.rx-label::after { content: ':'; color: #4a463e; margin-left: 4rpx; }
.rx-label.req::before { content: '*'; color: #b04a3a; margin-right: 6rpx; }
.rx-input {
  flex: 1; height: 72rpx; padding: 0 20rpx; font-size: 26rpx; color: #3a352c;
  border: 2rpx solid #e4ddca; border-radius: 8rpx; background: #fff;
}
.rx-input.mini { flex: none; width: 120rpx; text-align: center; padding: 0 8rpx; }
.rx-unit { font-size: 24rpx; color: #7d7563; margin: 0 12rpx 0 8rpx; }
.rx-icon-btn {
  width: 64rpx; height: 72rpx; line-height: 72rpx; text-align: center;
  font-size: 34rpx; color: #307a53; border: 2rpx solid #e4ddca;
  border-left: none; border-radius: 0 8rpx 8rpx 0; background: #f7f3e9; flex-shrink: 0;
}
/* 姓名输入自动下拉 */
.rx-field.name-field-wrap { position: relative; }
.name-input-wrap { position: relative; flex: 1; }
.name-dropdown {
  position: absolute; top: 70rpx; left: 0; right: 0; z-index: 30;
  max-height: 480rpx; overflow-y: auto; background: #fff;
  border: 2rpx solid #d8cfb6; border-radius: 8rpx;
  box-shadow: 0 8rpx 24rpx rgba(48,122,83,.16);
}
.nd-item {
  display: flex; flex-direction: column; gap: 6rpx;
  padding: 18rpx 20rpx; border-bottom: 2rpx solid #f0ebdd;
}
.nd-item:last-child { border-bottom: none; }
.nd-item:active { background: #f7f3e9; }
.nd-name { font-size: 28rpx; color: #3a352c; font-weight: 600; }
.nd-spec { font-size: 24rpx; color: #8a8270; }
.nd-empty { color: #9a917e; font-size: 26rpx; text-align: center; display: block; }
.rx-age-switch { display: flex; gap: 16rpx; }
.rx-radio.dot { display: flex; align-items: center; gap: 8rpx; }
.rx-dot {
  width: 22rpx; height: 22rpx; border: 2rpx solid #b9ad8f; border-radius: 50%;
  display: inline-block; background: #fff;
}
.rx-dot.on { border-color: #fff; background: #fff; box-shadow: inset 0 0 0 4px #fff; }
.rx-radio.dot.on .rx-dot { border-color: #fff; }
.rx-radio.dot:not(.on) .rx-dot { border-color: #b9ad8f; background: #fff; }
.rx-radio.dot.on { background: #e07a3f; border-color: #e07a3f; color: #fff; }
.rx-add-btn {
  font-size: 26rpx; color: #fff; background: #307a53;
  padding: 10rpx 26rpx; border-radius: 8rpx;
}
.rx-empty { font-size: 26rpx; color: #a89f8c; padding: 24rpx 0; text-align: center; }
/* 药品查询框 + 下拉（与姓名一致风格） */
.rx-goods-head { justify-content: flex-start; gap: 24rpx; }
.rx-goods-title { flex: none; }
.rx-goods-tools { display: flex; align-items: center; gap: 16rpx; flex: none; }
.rx-goods-search { position: relative; }
.rx-goods-search .rx-input { flex: none; width: 520rpx; }
.rx-goods-search .rx-input::placeholder { font-weight: normal; }
.rx-common-btn {
  font-size: 26rpx; color: #fff; background: #c8873a;
  padding: 14rpx 28rpx; border-radius: 8rpx; white-space: nowrap;
}
.goods-dropdown { position: absolute; top: 68rpx; left: 0; right: 0; z-index: 35; max-height: 640rpx; overflow-y: auto; background: #fff; border: 1rpx solid #d8cfb6; border-radius: 8rpx; box-shadow: 0 12rpx 36rpx rgba(48,122,83,.16); }
.gd-item { display: flex; flex-direction: column; gap: 6rpx; padding: 16rpx 20rpx; border-bottom: 1rpx solid #f0ebdd; }
.gd-item:active { background: #f7f3e9; }
.gd-name { font-size: 26rpx; font-weight: 600; color: #3a352c; }
.gd-spec { font-size: 24rpx; color: #8a8272; }
.gd-pager { display: flex; align-items: center; justify-content: space-between; gap: 16rpx; padding: 16rpx 20rpx; background: #faf7ee; border-top: 1rpx solid #e4ddca; }
.gd-btn { font-size: 24rpx; color: #307a53; background: #fff; border: 1rpx solid #cfe0d3; border-radius: 8rpx; padding: 6rpx 20rpx; }
.gd-btn.disabled { color: #b9b2a2; border-color: #e4ddca; }
.gd-info { font-size: 24rpx; color: #7d7563; }
.gd-empty { padding: 24rpx 20rpx; font-size: 26rpx; color: #a89f8c; text-align: center; }
/* 可编辑药品明细行 */
.rx-item { border-top: 1rpx solid #eee6d4; padding: 20rpx 0; }
.ri-line { display: flex; align-items: center; flex-wrap: wrap; gap: 12rpx; }
.ri-idx { font-size: 26rpx; color: #7d7563; width: 44rpx; flex-shrink: 0; }
.ri-name { font-size: 28rpx; font-weight: 600; color: #3a352c; min-width: 320rpx; max-width: 440rpx; }
.ri-spec-input { width: 200rpx; height: 60rpx; padding: 0 12rpx; font-size: 24rpx; color: #3a352c; border: 1rpx solid #e4ddca; border-radius: 8rpx; background: #fff; }
.ri-del { font-size: 24rpx; color: #b04a3a; margin-left: auto; }
.ri-meta { font-size: 24rpx; color: #8a8272; margin-top: 12rpx; line-height: 1.5; }
.ri-input, .ri-sel { height: 60rpx; font-size: 24rpx; color: #3a352c; border: 1rpx solid #e4ddca; border-radius: 8rpx; background: #fff; padding: 0 8rpx; }
.ri-input { width: 104rpx; text-align: center; }
.ri-input.days { width: 192rpx; }
.ri-sel { width: 200rpx; box-sizing: border-box; display: flex; align-items: center; justify-content: center; position: relative; }
.ri-sel-txt { flex: 1; text-align: center; }
.ri-sel-arrow { position: absolute; right: 12rpx; top: 50%; transform: translateY(-50%); font-size: 20rpx; color: #8a8272; line-height: 1; }
.ri-unit-txt { font-size: 24rpx; color: #8a8272; }
.ri-memo { margin-top: 16rpx; display: flex; align-items: center; gap: 16rpx; padding-left: 44rpx; }
.ri-memo input { height: 56rpx; font-size: 24rpx; padding: 0 16rpx; border: 1rpx solid #e4ddca; border-radius: 8rpx; width: 400rpx; }
.ri-effect { margin-top: 12rpx; padding-left: 44rpx; display: flex; flex-wrap: wrap; gap: 12rpx; }
.ri-efftag { font-size: 24rpx; color: #5a89b8; background: #eaf2fb; padding: 8rpx 20rpx; border-radius: 8rpx; line-height: 1.4; }
.ri-efftag.on { background: #3f7fd1; color: #fff; }
.ri-eff-input { font-size: 24rpx; color: #3a3630; height: 56rpx; line-height: 56rpx; padding: 0 16rpx; border: 1rpx solid #d8d1bf; border-radius: 8rpx; width: 280rpx; }
.ri-trash { width: 36rpx; height: 36rpx; flex-shrink: 0; background-image: url("data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjYjA0YTNhIiBzdHJva2Utd2lkdGg9IjIiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCI+PHBhdGggZD0iTTMgNmgxOE04IDZWNGg4djJtMyAwdjE0YTIgMiAwIDAgMS0yIDJIN2EyIDIgMCAwIDEtMi0yVjZtNSA0djdtNC03djciLz48L3N2Zz4="); background-repeat: no-repeat; background-position: center; background-size: contain; cursor: pointer; }
.rx-upload-block { margin-top: 24rpx; }
.rx-upload-title { font-size: 30rpx; color: #5a554c; margin-bottom: 20rpx; }
.rx-upload-box { width: 356rpx; height: 356rpx; border: 2rpx dashed #d9d9d9; border-radius: 12rpx; display: flex; align-items: center; justify-content: center; overflow: hidden; }
.rx-upload-plus { font-size: 64rpx; color: #8c939d; line-height: 1; font-weight: 300; }
.rx-upload-img { width: 100%; height: 100%; }
/* 问诊信息（单选） */
.ask-card { padding: 24rpx 32rpx 32rpx; }
.ask-head { display: flex; align-items: center; gap: 20rpx; font-size: 30rpx; font-weight: 600; color: #3a352c; margin-bottom: 20rpx; }
.ask-head::before { content: ''; width: 40rpx; height: 2rpx; background: #d9d9d9; }
.ask-head::after { content: ''; flex: 1; height: 2rpx; background: #e6e6e6; }
.ask-row { display: flex; align-items: center; margin: 32rpx 0; }
.ask-label { font-size: 30rpx; color: #5a554c; margin-right: 56rpx; }
.ask-radio { display: flex; align-items: center; gap: 14rpx; font-size: 30rpx; color: #303133; margin-right: 80rpx; }
.ask-radio.on { color: #ff6a00; }
.ask-dot {
  width: 34rpx; height: 34rpx; border: 4rpx solid #c0c4cc; border-radius: 50%;
  background: #fff; box-sizing: border-box; display: flex; align-items: center; justify-content: center; flex-shrink: 0;
}
.ask-dot.on { border-color: #ff6a00; }
.ask-dot.on::after { content: ''; width: 14rpx; height: 14rpx; border-radius: 50%; background: #ff6a00; }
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
.gp-close.x-close { font-size: 36rpx; line-height: 1; padding: 0 10rpx; }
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

/* 系统分类标签弹层 */
.dict-panel { height: auto; max-height: none; }
.goods-panel.dict-panel { width: 78.4%; max-width: 1760rpx; height: auto; max-height: none; }
.dict-selected { display: flex; align-items: center; padding: 12rpx 0 24rpx; border-bottom: 1rpx solid #eee6d4; }
.dict-sel-label { font-size: 26rpx; color: #7d7563; margin-right: 20rpx; }
.dict-sel-value { font-size: 26rpx; color: #307a53; background: #eef4f0; padding: 8rpx 24rpx; border-radius: 6rpx; }
.dict-group { padding: 24rpx 0; }
.dict-group-title { font-size: 28rpx; font-weight: 600; color: #4a463e; }
.dict-tags { display: flex; flex-wrap: wrap; gap: 14rpx; margin-top: 20rpx; }
.dict-tag {
  font-size: 24rpx; color: #5a89b8; background: #eaf2fb;
  padding: 10rpx 22rpx; border-radius: 8rpx;
}
.dict-tag.on { background: #307a53; color: #fff; }
.dict-foot { display: flex; justify-content: center; gap: 30rpx; padding-top: 20rpx; border-top: 1rpx solid #eee6d4; flex: 0 0 auto; }
.dict-cancel { font-size: 26rpx; color: #7d7563; background: #f0eadb; padding: 16rpx 60rpx; border-radius: 8rpx; }
.dict-ok { font-size: 26rpx; color: #fff; background: #e07a3f; padding: 16rpx 60rpx; border-radius: 8rpx; }
/* 医师管理 */
.doctor-manage { padding: 20rpx 40rpx 60rpx; }
.dm-toolbar { display: flex; align-items: center; gap: 16rpx; margin-bottom: 24rpx; }
.rxm-status-row { flex-wrap: wrap; margin-bottom: 24rpx; }
.emp-sign-thumb { width: 64rpx; height: 48rpx; flex-shrink: 0; }
.dm-emp-picker { flex: 1; min-width: 0; }
.emp-picker-val { display: flex; align-items: center; }
.rxm-list { min-width: 1940rpx; border-top: 2rpx solid #ecebe8; }
.rxm-tr { display: flex; align-items: flex-start; border-bottom: 2rpx solid #ecebe8; }
.rxm-th { background: #f8f8f6; color: #7d7563; font-weight: 600; }
.rxm-td { padding: 14rpx 10rpx; font-size: 24rpx; line-height: 1.45; color: #3a3630; white-space: pre-line; word-break: break-all; }
.rxm-th .rxm-td { white-space: nowrap; }
.rxm-td.col-org { flex: 2.2; min-width: 300rpx; }
.rxm-td.col-type { flex: 1; min-width: 140rpx; }
.rxm-td.col-patient { flex: 1.1; min-width: 160rpx; }
.rxm-td.col-complaint { flex: 0.8; min-width: 110rpx; }
.rxm-td.col-diag { flex: 0.8; min-width: 110rpx; }
.rxm-td.col-doctor { flex: 0.8; min-width: 110rpx; }
.rxm-td.col-pharmacist { flex: 0.9; min-width: 130rpx; }
.rxm-td.col-drugtype { flex: 1; min-width: 150rpx; }
.rxm-td.col-drug { flex: 2.2; min-width: 320rpx; }
.rxm-td.col-status { flex: 0.8; min-width: 110rpx; }
.rxm-td.col-date { flex: 1.1; min-width: 170rpx; }
.rxm-td.col-op { flex: none; width: 120rpx; color: #1677ff; text-align: center; }
.rxm-td.col-op.col-op-multi { width: 170rpx; }
.rxm-op-link { display: block; color: #1677ff; line-height: 1.65; cursor: pointer; }
.rxm-td.col-chat { flex: none; width: 120rpx; text-align: center; }
.rxm-chat-icon { display: inline-block; width: 64rpx; height: 64rpx; vertical-align: middle; cursor: pointer; }
.rxm-chat-icon.off { opacity: .45; filter: grayscale(1); }
.chat-panel { width: 92%; max-width: 1100rpx; height: 80vh; background: #f2f5f9; border-radius: 16rpx; display: flex; flex-direction: column; padding: 24rpx 28rpx; box-sizing: border-box; }
.chat-body { flex: 1; overflow-y: auto; padding: 12rpx 0; }
.chat-msg { display: flex; align-items: flex-start; margin-bottom: 28rpx; }
.chat-left { justify-content: flex-start; }
.chat-right { justify-content: flex-end; }
.chat-avatar { width: 80rpx; height: 80rpx; border-radius: 50%; flex-shrink: 0; }
.chat-bubble { max-width: 76%; margin: 0 16rpx; padding: 20rpx 26rpx; background: #fff; border-radius: 14rpx; font-size: 28rpx; line-height: 1.55; color: #1f2329; word-break: break-all; white-space: pre-line; box-shadow: 0 2rpx 8rpx rgba(0,0,0,.04); }
.chat-card-text { font-size: 28rpx; line-height: 1.6; }
.chat-rx-img { width: 100%; max-width: 440rpx; }
.chat-foot { height: 112rpx; display: flex; align-items: center; justify-content: center; gap: 32rpx; border-top: 2rpx solid #e2e6ec; }
.chat-answer { min-width: 160rpx; height: 68rpx; line-height: 68rpx; text-align: center; background: #1677ff; color: #fff; border-radius: 10rpx; font-size: 28rpx; cursor: pointer; }
.chat-tip { font-size: 24rpx; color: #8a8f99; }
/* 处方详情左侧抽屉 */
.rxm-drawer-mask { justify-content: flex-start; align-items: stretch; }
.rxm-drawer { width: 41%; min-width: 960rpx; max-width: 92%; height: 100%; background: #fff; display: flex; flex-direction: column; box-shadow: 6rpx 0 28rpx rgba(0,0,0,.12); }
.rxm-drawer .gp-head { flex-shrink: 0; border-bottom: 2rpx solid #e8e8e8; padding: 24rpx 36rpx; margin-bottom: 0; }
.rxm-drawer-body { flex: 1; overflow-y: auto; padding: 20rpx 36rpx 60rpx; box-sizing: border-box; }
.rxd-sec-title { position: relative; font-size: 28rpx; font-weight: 600; color: #303133; margin: 28rpx 0 24rpx; padding-left: 16rpx; }
.rxd-sec-title::after { content: ''; position: absolute; left: 140rpx; right: 0; top: 50%; height: 2rpx; background: #e6e6e6; }
.rxd-row { display: flex; gap: 28rpx; margin-bottom: 20rpx; }
.rxd-cell { flex: 1; min-width: 0; display: flex; align-items: flex-start; font-size: 24rpx; line-height: 1.75; }
.rxd-label { flex: none; width: 152rpx; text-align: right; color: #909399; margin-right: 12rpx; }
.rxd-val { flex: 1; color: #1f2329; font-weight: 600; word-break: break-all; }
.rxd-paper-canvas { position: absolute; left: -99999px; top: 0; width: 750px; height: 1180px; pointer-events: none; }
.rxd-paper { text-align: center; }
.rxd-paper-img { width: 90%; }
.rxd-paper-tip { font-size: 26rpx; color: #909399; line-height: 120rpx; }
.rxd-paper-foot { text-align: center; margin-top: 24rpx; }
.rxd-refresh-btn { display: inline-block; padding: 14rpx 36rpx; background: #ff7d2d; color: #fff; border-radius: 8rpx; font-size: 26rpx; cursor: pointer; }
.dm-search-wrap { position: relative; flex: 1; max-width: 480rpx; }
.dm-search { flex: 1; width: 100%; max-width: none; padding-right: 56rpx; box-sizing: border-box; }
.dm-search-clear { position: absolute; right: 12rpx; top: 50%; transform: translateY(-50%); width: 40rpx; height: 40rpx; line-height: 40rpx; text-align: center; font-size: 32rpx; color: #8c8578; cursor: pointer; }
.dm-search-clear:hover { color: #3a352c; }
.dm-btn { padding: 0 32rpx; height: 72rpx; line-height: 72rpx; font-size: 26rpx; color: #4a463e; background: #f0eadb; border-radius: 8rpx; white-space: nowrap; }
.dm-btn.primary { background: #307a53; color: #fff; }
.dm-table-wrap { width: 100%; }
.dm-table { min-width: max-content; border: 2rpx solid #e4ddca; border-radius: 8rpx; }
.dm-tr { display: flex; align-items: stretch; border-bottom: 2rpx solid #eee6d4; min-height: 72rpx; }
.dm-tr:last-child { border-bottom: none; }
.dm-th { background: #f3eee2; font-weight: 600; color: #3a352c; }
.dm-tr:not(.dm-th):active { background: #f7f3e9; }
.dm-tr > .dm-td:first-child { flex: none; width: 220rpx; min-width: 220rpx; position: sticky; left: 0; z-index: 1; background: #fff; }
.dm-tr.dm-th > .dm-td:first-child { z-index: 2; background: #f3eee2; }
.dm-tr:not(.dm-th):active > .dm-td:first-child { background: #f7f3e9; }
.dm-td { flex: 1; min-width: 160rpx; padding: 16rpx 14rpx; font-size: 24rpx; color: #3a3630; border-right: 2rpx solid #eee6d4; display: flex; align-items: center; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dm-td:last-child { border-right: none; }
.dm-td.dm-op { flex: none; min-width: 96rpx; width: 96rpx; justify-content: center; color: #307a53; }
.goods-panel.doctor-panel { width: 92.4%; max-width: 1540rpx; height: auto; max-height: 86vh; }
.dp-body { flex: 1; overflow-y: auto; padding: 4rpx 0; }
.dp-grid { display: flex; flex-direction: column; gap: 20rpx; }
.dp-row { display: flex; align-items: center; gap: 28rpx; width: 100%; }
.dp-field { flex: 1; min-width: 0; display: flex; align-items: center; }
.dp-row > .dp-field:nth-child(1) { flex: 2; }
.dp-row > .dp-field:nth-child(2) { flex: 3; }
.dp-row.dp-img-row > .dp-field { flex: 1; }
.dp-field.full { flex: none; width: 100%; }
.dp-label { display: block; width: 180rpx; flex-shrink: 0; font-size: 26rpx; color: #4a463e; text-align: right; margin-right: 16rpx; }
.dp-val { flex: 1; font-size: 26rpx; color: #7d7563; text-align: left; }
.dp-field .rx-input, .dp-textarea { text-align: left; }
.dp-field .rx-row.inline { justify-content: flex-start; }
.dp-textarea { flex: 1; height: 120rpx; padding: 10rpx 20rpx; font-size: 26rpx; color: #3a352c; border: 2rpx solid #e4ddca; border-radius: 8rpx; background: #fff; box-sizing: border-box; }
.dp-upload { width: 128rpx; height: 128rpx; border: 2rpx dashed #d9d9d9; border-radius: 8rpx; display: flex; align-items: center; justify-content: center; overflow: hidden; flex-shrink: 0; cursor: pointer; }
.dp-upload-img { width: 100%; height: 100%; pointer-events: none; }
.dp-upload-plus { font-size: 48rpx; color: #8c939d; line-height: 1; font-weight: 300; }
#empSignPad, #doctorSignPad { z-index: 60; }
.sign-wrap { padding: 10rpx; background: #fbfaf7; border: 2rpx solid #e4ddca; border-radius: 8rpx; }
.sign-canvas { display: block; width: 100%; height: 360rpx; background: #fff; cursor: crosshair; touch-action: none; user-select: none; -webkit-user-select: none; -webkit-user-drag: none; }
.sign-tip { font-size: 22rpx; color: #7d7563; padding: 10rpx 4rpx 0; }

@media (max-width: 900px) {
  .date-con { display: none; }
  .rp-audit { min-width: 45%; }
}
</style>
