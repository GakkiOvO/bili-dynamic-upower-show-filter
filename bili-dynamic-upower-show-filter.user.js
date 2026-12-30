// ==UserScript==
// @name         B站首页「动态」充电视频显示/过滤
// @namespace    bili-dynamic-upower-show-filter
// @version      1.5.0
// @description  首页顶部「动态」悬停弹窗和首页推荐信息流里，给充电专属视频缩略图补上和动态详情页一致的「充电专属」角标，并在标题前加上和「专栏」标签同款的「充电」标签；油猴菜单里可切换过滤，把它们隐藏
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
  var FEED_CARD_SEL = '.feed-card .bili-video-card';
  var BADGE_CLS = 'bili-upower-badge';
  var TAG_CLS = 'bili-upower-tag';
  var HIDDEN_CLS = 'bili-upower-hidden';
  var ITEM_CLS = 'bili-upower-item';
  var DATA_ATTR = 'data-bili-upower-bvid';
  var STYLE_ID = 'bili-upower-badge-style';
  // 和动态详情页 .bili-dyn-card-video__badge 里那张「⚡」小图同一个地址
  var BADGE_IMG = 'https://i1.hdslb.com/bfs/activity-plat/static/20230112/3b3c5705bda98d50983f6f47df360fef/qcRJ6sJU91.png@!web-dynamic.webp';
  var API = 'https://api.bilibili.com/x/web-interface/view?bvid=';
  var FILTER_KEY = 'bili-upower-filter';
  var SCAN_DELAY = 120;
  var MAX_CONCURRENT = 3;

  var cache = {}; // bvid -> Promise<boolean>
  var reqQueue = [];
  var activeReq = 0;
  var scheduled = false;
  var filterOn = GM_getValue(FILTER_KEY, false);
  var menuCmdId = null;

  /* ---------- 样式：角标照搬动态详情页；标签照搬弹窗「专栏」标签 ---------- */

  function injectStyle() {
    if (document.getElementById(STYLE_ID)) return;
    var st = document.createElement('style');
    st.id = STYLE_ID;
    st.textContent =
      /* 动态弹窗小封面：原尺寸 ×0.68 */
      '.' + BADGE_CLS + '{position:absolute;top:4px;right:4px;height:19px;padding:0 4px;box-sizing:border-box;' +
        'display:flex;align-items:center;justify-content:center;border-radius:2px;background:#ff6699;color:#fff;' +
        'font-size:12px;font-weight:400;line-height:12px;z-index:10;pointer-events:none;user-select:none;' +
        'transform:scale(.68);transform-origin:100% 0;}' +
      '.' + BADGE_CLS + ' .b-img{position:relative;width:16px;height:16px;flex:none;}' +
      '.' + BADGE_CLS + ' .b-img img{display:block;width:16px;height:16px;}' +
      /* 首页信息流大封面：不缩小，用正常尺寸 */
      '.bili-video-card__image .' + BADGE_CLS + '{transform:none;top:6px;right:6px;height:22px;padding:0 6px;' +
        'font-size:13px;line-height:13px;border-radius:3px;}' +
      '.bili-video-card__image .' + BADGE_CLS + ' .b-img,' +
      '.bili-video-card__image .' + BADGE_CLS + ' .b-img img{width:18px;height:18px;}' +
      /* 弹窗标题前的「充电」标签：规则照抄 .all-in-one-article-title .article-tag */
      '.all-in-one-article-title .' + TAG_CLS + '{width:32px;margin-right:4px;padding:0 2px;' +
        'color:var(--brand_pink,#ff6699);border:1px solid var(--brand_pink,#ff6699);border-radius:2px;font-size:12px;}' +
      /* 首页卡片标题前的「充电」标签（同款粉框） */
      '.bili-video-card__info--tit .' + TAG_CLS + '{display:inline-block;width:30px;height:18px;line-height:16px;' +
        'margin-right:4px;padding:0 2px;box-sizing:border-box;text-align:center;vertical-align:-3px;' +
        'color:var(--brand_pink,#ff6699);border:1px solid var(--brand_pink,#ff6699);border-radius:2px;' +
        'font-size:12px;font-weight:400;}' +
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

  /* ---------- 条目定位：动态弹窗条目 / 首页信息流视频卡 ---------- */

  function isFeedCard(item) {
    return item.classList.contains('bili-video-card');
  }

  function coverOf(item) {
    if (isFeedCard(item)) return item.querySelector('.bili-video-card__image');
    return item.querySelector('.cover');
  }

  function titleOf(item) {
    if (isFeedCard(item)) return item.querySelector('.bili-video-card__info--tit');
    return item.querySelector('.all-in-one-article-title .title-text') || item.querySelector('.title-text');
  }

  function itemHost(item) {
    // 首页卡片隐藏整个 .feed-card（信息流网格子项），弹窗条目隐藏外层 <a>
    return item.closest('.feed-card') || item.closest('a') || item;
  }

  function extractBvid(item) {
    if (!isFeedCard(item) && !item.closest('.dynamic-panel-popover')) return '';
    var a = item.querySelector('a[href*="/video/BV"]');
    if (!a) return '';
    var m = (a.getAttribute('href') || '').match(/BV[0-9A-Za-z]+/);
    return m ? m[0] : '';
  }

  function addBadge(item) {
    var cover = coverOf(item);
    if (!cover) return;
    if (cover.querySelector('.' + BADGE_CLS)) return;
    if (getComputedStyle(cover).position === 'static') cover.style.position = 'relative';
    cover.appendChild(makeBadge());
  }

  function addTag(item) {
    if (item.querySelector('.' + TAG_CLS)) return;
    var title = titleOf(item);
    if (!title || !title.parentNode) return;
    var t = document.createElement('span');
    t.className = TAG_CLS;
    t.textContent = '充电';
    if (isFeedCard(item)) {
      // h3.bili-video-card__info--tit > a，插在标题文字前
      title.insertBefore(t, title.firstChild);
    } else {
      title.parentNode.insertBefore(t, title);
    }
  }

  function resetVisual(item) {
    var badges = item.querySelectorAll('.' + BADGE_CLS);
    for (var i = 0; i < badges.length; i++) badges[i].parentNode.removeChild(badges[i]);
    var tags = item.querySelectorAll('.' + TAG_CLS);
    for (var j = 0; j < tags.length; j++) tags[j].parentNode.removeChild(tags[j]);
    item.classList.remove(ITEM_CLS);
    item.classList.remove(HIDDEN_CLS);
    var host = itemHost(item);
    if (host) host.classList.remove(HIDDEN_CLS);
    item.removeAttribute(DATA_ATTR);
  }

  /* ---------- 过滤开关：开启后隐藏充电专属的视频动态与首页信息流卡片 ---------- */

  function applyFilterTo(item) {
    var host = itemHost(item);
    if (filterOn) host.classList.add(HIDDEN_CLS);
    else host.classList.remove(HIDDEN_CLS);
  }

  function applyFilterAll() {
    var list = document.querySelectorAll('.' + ITEM_CLS);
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

  /* ---------- 判定：视频信息接口 is_upower_exclusive（带并发限流，避免首页一次请求过多） ---------- */

  function pumpQueue() {
    while (activeReq < MAX_CONCURRENT && reqQueue.length) {
      activeReq++;
      (function (job) {
        setTimeout(function () {
          function finish(v) {
            activeReq--;
            job.resolve(v);
            pumpQueue();
          }
          GM_xmlhttpRequest({
            method: 'GET',
            url: API + encodeURIComponent(job.bvid),
            timeout: 8000,
            onload: function (res) {
              var v = false;
              try {
                var j = JSON.parse(res.responseText);
                v = !!(j && j.data && j.data.is_upower_exclusive === true);
              } catch (e) {}
              finish(v);
            },
            onerror: function () { finish(false); },
            ontimeout: function () { finish(false); },
          });
        }, 80);
      })(reqQueue.shift());
    }
  }

  function isUpower(bvid) {
    if (!cache[bvid]) {
      cache[bvid] = new Promise(function (resolve) {
        reqQueue.push({ bvid: bvid, resolve: resolve });
        pumpQueue();
      });
    }
    return cache[bvid];
  }

  /* ---------- 扫描：弹窗里只处理视频动态；首页只处理信息流视频卡 ---------- */

  function scan() {
    var items = document.querySelectorAll(ITEM_SEL + ',' + FEED_CARD_SEL);
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      var bvid = extractBvid(it);
      if (!bvid) continue;
      var prev = it.getAttribute(DATA_ATTR);
      if (prev === bvid) {
        // 已标记过：Vue 重渲染可能抹掉节点，补齐并重新套用过滤状态
        it.classList.add(ITEM_CLS);
        var cov = coverOf(it);
        if (cov && !cov.querySelector('.' + BADGE_CLS)) addBadge(it);
        if (!it.querySelector('.' + TAG_CLS)) addTag(it);
        applyFilterTo(it);
        continue;
      }
      if (prev && prev !== bvid) resetVisual(it); // 卡片被复用换成了别的视频
      (function (item, id) {
        isUpower(id).then(function (yes) {
          if (!yes || !item.isConnected) return;
          if (extractBvid(item) !== id) return;
          item.setAttribute(DATA_ATTR, id);
          item.classList.add(ITEM_CLS);
          addBadge(item);
          addTag(item);
          applyFilterTo(item);
        });
      })(it, bvid);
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
