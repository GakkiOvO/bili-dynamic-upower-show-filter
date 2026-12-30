# bili-dynamic-upower-show-filter · B站充电视频显示/过滤

给 B 站网页版首页的充电专属视频加标识和过滤：在 **首页推荐信息流里的视频卡片** 和 **首页顶部「动态」悬停弹窗** 里，充电视频缩略图右上角补上和动态详情页一致的「⚡充电专属」角标，标题前再加一个和「专栏」标签同款的「充电」标签；不想要还能在油猴菜单里一键把它们过滤掉。

## 功能

- **首页推荐信息流支持**：首页信息流里的视频卡片（`.feed-card .bili-video-card`）自动识别视频（`a[href*="/video/BV"]`），请求 `x/web-interface/view?bvid=` 看 `data.is_upower_exclusive`；为 `true` 时在封面右上角补上和动态详情页一致的「⚡充电专属」角标（正常尺寸，不缩小），并在标题 `h3.bili-video-card__info--tit` 前插粉框「充电」标签；卡片被复用/重渲染后会自动校正
- **「动态」弹窗角标**：在「动态」悬停弹窗历史动态列表里自动识别视频动态，同样按 `is_upower_exclusive` 判定，在缩略图右上角补上和动态详情页一致的「⚡充电专属」角标（样式数值照搬 `.bili-dyn-card-video__badge` 的计算样式：`#ff6699` 粉底、12px 白字、高 19px、圆角 2px）
- **角标尺寸适配**：弹窗小缩略图用 `transform: scale(.68)` 等比缩放（`transform-origin: 100% 0`），`top/right: 4px` 贴齐右上角；首页信息流卡片封面较大，用正常尺寸贴齐右上角
- **标题前「充电」标签**：动态弹窗里和「专栏」标签同款样式（规则照搬 `.all-in-one-article-title .article-tag`：`--brand_pink` 文字 + 1px 描边、圆角 2px、12px），插在 `.title-text` 前面；首页卡片标题前插同款粉框标签
- **过滤开关**：油猴菜单里点「过滤动态充电视频 (已开启/已关闭)」切换——已开启则首页信息流里的充电视频卡片和弹窗里的充电视频动态一并隐藏；已关闭则正常显示，只加角标和标签。状态用 `GM_setValue` 持久化（key：`bili-upower-filter`）
- 非视频动态 / 非视频卡片（直播、广告、专栏等）不处理；按 bvid 缓存，不重复请求，并发请求做了限流（同时最多 3 个、间隔 80ms）

## 安装

### 方式一：从油猴脚本商店（Greasy Fork）安装

1. 先给浏览器装 [Tampermonkey](https://www.tampermonkey.net/)（篡改猴）。Chrome / Edge 装完记得把图标固定到工具栏（点右上角拼图图标 → 图钉），不然找不到入口
2. 打开 Greasy Fork，搜索「**充电视频显示/过滤**」或脚本标题「**B站充电视频显示/过滤**」，进入脚本页
3. 点页面上的绿色「安装此脚本」，Tampermonkey 会弹出安装页，确认脚本名和权限后点「安装」
4. 刷新 `https://www.bilibili.com/`，首页推荐信息流和「动态」弹窗里的充电专属视频会带上角标和「充电」标签

> 走商店安装的好处是版本更新由商店推送，油猴会自己提示升级，不用手动重装。如果商店里暂时还是旧版本（1.5.0，旧名），可先去 Greasy Fork 脚本页同步更新，或先用方式二安装 1.6.0。

### 方式二：从 GitHub 直接安装（现在就能用）

1. 同上，先装 Tampermonkey
2. 点这个链接：[安装 bili-dynamic-upower-show-filter](https://github.com/GakkiOvO/bili-dynamic-upower-show-filter/raw/main/bili-dynamic-upower-show-filter.user.js)
3. Tampermonkey 会自己弹出安装页，显示脚本名（B站充电视频显示/过滤）、版本（当前 1.6.0）和权限，点「安装」
4. 打开并刷新 `https://www.bilibili.com/`，看首页推荐信息流或悬停顶部「动态」查看效果

> 这条是给等不及商店审核的人用的。脚本头里带了 `@updateURL` / `@downloadURL`，指向这个 Raw 地址，油猴会定期回来查版本号，所以走这条路也能自动升级。
>
> GitHub Raw 有约 5 分钟的 CDN 缓存（`Cache-Control: max-age=300`），刚更新完如果安装页显示的版本号还是旧的，把链接换成 `...user.js?v=1.6.0` 或过几分钟再装。

### 方式三：从油猴面板手动装（离线兜底）

网络拉不了链接、或者只想本地放一份的时候用这个：

1. 点浏览器工具栏的 Tampermonkey 图标 →「管理面板 / Dashboard」
2. 点左上角的「+」（添加新脚本），进入编辑器
3. 把仓库里 `bili-dynamic-upower-show-filter.user.js` 的全部内容粘进去（先 Ctrl+A 删掉模板）
4. Ctrl+S 保存，列表里状态变成「已启用」
5. 面板里的「实用工具 / Utilities → 从 URL 安装 / Install from URL」填 GitHub Raw 链接，效果等同于方式二

### 装完怎么确认

- 管理面板里能看到「B站充电视频显示/过滤」，开关是打开的，版本号 1.6.0
- 首页推荐信息流：充电专属视频卡片的封面右上角有「⚡充电专属」角标，标题前有「充电」标签；普通视频卡片没有
- 首页悬停顶部「动态」：充电专属视频的缩略图右上角有粉色「⚡充电专属」角标，标题前有粉框「充电」标签；普通视频两者都没有
- 点油猴菜单里的「过滤动态充电视频 (已开启/已关闭)」可以切换隐藏 / 恢复（首页信息流和弹窗一起生效）

### 只保留一个实例

之前装过旧版本（旧名「B站首页「动态」充电视频显示/过滤」或更早的「B站首页 · 动态弹窗充电专属角标」）的，先去管理面板把旧的删掉再装新的。

> Chrome / Edge 新版如果装完没反应：进 `chrome://extensions`（Edge 是 `edge://extensions`）→ Tampermonkey 的「详情」→ 确认「允许运行用户脚本」已打开。

## 用法

1. 打开 B 站首页，看推荐信息流
2. 首页推荐信息流里充电专属的视频卡片：封面右上角有「⚡充电专属」角标，标题前有「充电」标签
3. 鼠标悬停顶部「动态」：弹窗里充电专属的视频动态，右上角有「⚡充电专属」角标，标题前有「充电」标签
4. 不想看到它们：点浏览器工具栏的 Tampermonkey 图标 → 点「过滤动态充电视频 (已关闭)」→ 变成「(已开启)」，首页信息流里的充电视频卡片和弹窗里该类动态一并消失；再点一次恢复

## 说明

- `@match https://www.bilibili.com/*`，只在首页生效
- 通过 `MutationObserver` 监听弹窗出现与列表/信息流变化，`GM_xmlhttpRequest` 调接口（`@connect api.bilibili.com`）；接口请求按 bvid 缓存并限流（并发 ≤3、间隔 80ms）
- 首页信息流里只处理带 `/video/BV` 链接的视频卡片，直播 / 广告 / 专栏等卡片不处理
- 角标 `pointer-events: none`，不影响点击
- 个人自用脚本，按现状提供，不保证长期可用；B 站接口或页面结构变化可能需要跟进修改

## 文件

```
bili-dynamic-upower-show-filter.user.js   # 油猴脚本本体
README.md                                 # 本文件
```
