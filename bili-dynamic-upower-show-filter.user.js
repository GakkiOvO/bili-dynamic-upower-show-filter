// ==UserScript==
// @name         B站首页「动态」充电视频显示/过滤
// @namespace    bili-dynamic-upower-show-filter
// @version      1.4.0
// @description  首页顶部「动态」悬停弹窗里，给充电专属的视频动态缩略图补上和动态详情页一致的「充电专属」角标，并在标题前加上和「专栏」标签同款的「充电」标签；油猴菜单里可切换「过滤动态充电视频」把它们隐藏
// @license      MIT
// @match        https://www.bilibili.com/*
// @updateURL    https://github.com/GakkiOvO/bili-dynamic-upower-show-filter/raw/main/bili-dynamic-upower-show-filter.user.js
// @downloadURL  https://github.com/GakkiOvO/bili-dynamic-upower-show-filter/raw/main/bili-dynamic-upower-show-filter.user.js
// @run-at       document-idle
// @grant        GM_xmlhttpRequest
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_registerMenuCommand
// @grant        GM_unregisterMenuCommand
// @connect      api.bilibili.com
// ==/UserScript==

(() => {
  'use strict';

  var ITEM_SEL = '.dynamic-panel-popover .header-dynamic-list-item';
  var BADGE_CLS = 'bili-upower-badge';
  var TAG_CLS = 'bili-upower-tag';
  var HIDDEN_CLS = 'bili-upower-hidden';
  var STYLE_ID = 'bili-upower-badge-style';
  // 和动态详情页 .bili-dyn-card-video__badge 里那张「⚡」小图同一个地址
  var BADGE_IMG = 'https://i1.hdslb.com/bfs/activity-plat/static/20230112/3b3c5705bda98d50983f6f47df360fef/qcRJ6sJU91.png@!web-dynamic.webp';
  var API = 'https://api.bilibili.com/x/web-interface/view?bvid=';
  var FILTER_KEY = 'bili-upower-filter';
  var SCAN_DELAY = 120;

  var cache = {}; // bvid -> Promise<boolean>
  var scheduled = false;
  var filterOn = GM_getValue(FILTER_KEY, false);
  var menuCmdId = null;

  /* ---------- 角标样式：数值照搬动态详情页 .bili-dyn-card-video__badge 的计算样式 ---------- */

  function injectStyle() {
    if (document.getElementById(STYLE_ID)) return;
    var st = document.createElement('style');
    st.id = STYLE_ID;
    st.textContent =
      '.' + BADGE_CLS + '{position:absolute;top:4px;right:4px;height:19px;padding:0 4px;box-sizing:border-box;' +
        'display:flex;align-items:center;justify-content:center;border-radius:2px;background:#ff6699;color:#fff;' +
        'font-size:12px;font-weight:400;line-height:12px;z-index:10;pointer-events:none;user-select:none;' +
        'transform:scale(.68);transform-origin:100% 0;}' +
      '.' + BADGE_CLS + ' .b-img{position:relative;width:16px;height:16px;flex:none;}' +
      '.' + BADGE_CLS + ' .b-img img{display:block;width:16px;height:16px;}' +
      // 标题前的「充电」标签：规则照抄弹窗里「专栏」标签 .all-in-one-article-title .article-tag
      '.all-in-one-article-title .' + TAG_CLS + '{width:32px;margin-right:4px;padding:0 2px;' +
        'color:var(--brand_pink,#ff6699);border:1px solid var(--brand_pink,#ff6699);border-radius:2px;font-size:12px;}' +
      '.' + HIDDEN_CLS + '{display:none!important;}';
    (document.head || document.documentElement).appendChild(st);
  }

  function makeBadge() {
    var b = document.createElement('div');
    b.className = BADGE_CLS;
    var box = document.createElement('div');
    box.className = 'b-img';
    var img = document.createElement('img');
    img.src = BADGE_IMG;
    img.alt = '';
    box.appendChild(img);
    b.appendChild(box);
    b.appendChild(document.createTextNode('充电专属'));
    return b;
  }

  function addBadge(item) {
    var cover = item.querySelector('.cover');
    if (!cover) return;
    if (cover.querySelector('.' + BADGE_CLS)) return;
    if (getComputedStyle(cover).position === 'static') cover.style.position = 'relative';
    cover.appendChild(makeBadge());
  }

  /* ---------- 标题前的「充电」标签：和「专栏」标签同款样式 ---------- */

  function addTag(item) {
    if (item.querySelector('.' + TAG_CLS)) return;
    var title = item.querySelector('.all-in-one-article-title .title-text') || item.querySelector('.title-text');
    if (!title || !title.parentNode) return;
    var t = document.createElement('span');
    t.className = TAG_CLS;
    t.textContent = '充电';
    title.parentNode.insertBefore(t, title);
  }

  /* ---------- 过滤开关：开启后隐藏充电专属的视频动态 ---------- */

  function applyFilterTo(item) {
    var host = item.closest('a') || item;
    if (filterOn) host.classList.add(HIDDEN_CLS);
    else host.classList.remove(HIDDEN_CLS);
  }

  function applyFilterAll() {
    var list = document.querySelectorAll('.bili-upower-item');
    for (var i = 0; i < list.length; i++) applyFilterTo(list[i]);
  }

  function renderMenu() {
    if (menuCmdId !== null) {
      try { GM_unregisterMenuCommand(menuCmdId); } catch (e) {}
    }
    menuCmdId = GM_registerMenuCommand('过滤动态充电视频 (' + (filterOn ? '已开启' : '已关闭') + ')', toggleFilter);
  }

  function toggleFilter() {
    filterOn = !filterOn;
    GM_setValue(FILTER_KEY, filterOn);
    renderMenu();
    applyFilterAll();
  }

  /* ---------- 判定：视频信息接口 is_upower_exclusive ---------- */

  function isUpower(bvid) {
    if (!cache[bvid]) {
      cache[bvid] = new Promise(function (resolve) {
        GM_xmlhttpRequest({
          method: 'GET',
          url: API + encodeURIComponent(bvid),
          timeout: 8000,
          onload: function (res) {
            var v = false;
            try {
              var j = JSON.parse(res.responseText);
              v = !!(j && j.data && j.data.is_upower_exclusive === true);
            } catch (e) {}
            resolve(v);
          },
          onerror: function () { resolve(false); },
          ontimeout: function () { resolve(false); },
        });
      });
    }
    return cache[bvid];
  }

  /* ---------- 扫描弹窗里的视频动态条目 ---------- */

  function scan() {
    if (!document.querySelector('.dynamic-panel-popover')) return;
    var items = document.querySelectorAll(ITEM_SEL);
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      if (it.querySelector('.' + BADGE_CLS)) continue;
      var a = it.querySelector('a[href*="/video/BV"]');
      if (!a) continue; // 专栏等非视频动态不处理
      var m = (a.getAttribute('href') || '').match(/BV[0-9A-Za-z]+/);
      if (!m) continue;
      (function (item, bvid) {
        isUpower(bvid).then(function (yes) {
          if (!yes) return;
          item.classList.add('bili-upower-item');
          addBadge(item);
          addTag(item);
          applyFilterTo(item);
        });
      })(it, m[0]);
    }
  }

  function schedule() {
    if (scheduled) return;
    scheduled = true;
    setTimeout(function () { scheduled = false; scan(); }, SCAN_DELAY);
  }

  /* ---------- 启动 ---------- */

  injectStyle();
  scan();
  new MutationObserver(schedule).observe(document.documentElement, { childList: true, subtree: true });
  renderMenu();

  window.__biliUpowerBadge = { rescan: scan, toggleFilter: toggleFilter };
})();
