# bili-dynamic-upower-show-filter · B站首页「动态」充电视频显示/过滤

给 B 站网页版首页顶部的「动态」悬停弹窗加充电专属标识：列表里的充电视频，缩略图右上角补上和动态详情页一致的「⚡充电专属」角标，标题前再加一个和「专栏」标签同款的「充电」标签；不想要还能在油猴菜单里一键把它们过滤掉。

## 功能

- **充电专属角标**：在「动态」悬停弹窗历史动态列表里自动识别视频动态（`a[href*="/video/BV"]`），请求 `x/web-interface/view?bvid=` 看 `data.is_upower_exclusive`；为 `true` 时在缩略图右上角补上和动态详情页一致的「⚡充电专属」角标（样式数值照搬 `.bili-dyn-card-video__badge` 的计算样式：`#ff6699` 粉底、12px 白字、高 19px、圆角 2px）
- **角标尺寸适配**：用 `transform: scale(.68)` 等比缩放（`transform-origin: 100% 0`），`top/right: 4px` 贴齐右上角，适配弹窗小缩略图
- **标题前「充电」标签**：和弹窗里「专栏」标签同款样式（规则照搬 `.all-in-one-article-title .article-tag`：`--brand_pink` 文字 + 1px 描边、圆角 2px、12px），插在 `.title-text` 前面
- **过滤开关**：油猴菜单里点「过滤动态充电视频 (已开启/已关闭)」切换——已开启则弹窗里隐藏充电专属的视频动态；已关闭则正常显示，只加角标和标签。状态用 `GM_setValue` 持久化（key：`bili-upower-filter`）
- 非视频动态（专栏等）不处理，不重复请求（按 bvid 缓存）

## 安装

### 方式一：从油猴脚本商店（Greasy Fork）安装

> 商店版正在准备中，下面的链接先用占位符，正式发布后替换。

1. 先给浏览器装 [Tampermonkey](https://www.tampermonkey.net/)（篡改猴）。Chrome / Edge 装完记得把图标固定到工具栏（点右上角拼图图标 → 图钉），不然找不到入口
2. 打开 Greasy Fork 上的脚本页：`https://greasyfork.org/zh-CN/scripts/000000-bili-dynamic-upower-show-filter` ← *占位链接，发布后替换*
3. 点页面上的绿色「安装此脚本」，Tampermonkey 会弹出安装页，确认脚本名和权限后点「安装」
4. 刷新 `https://www.bilibili.com/`，鼠标悬停顶部「动态」，弹窗里充电专属的视频动态会带上角标和「充电」标签

走商店安装的好处是版本更新由商店推送，油猴会自己提示升级，不用手动重装。

### 方式二：从 GitHub 直接安装（现在就能用）

1. 同上，先装 Tampermonkey
2. 点这个链接：[安装 bili-dynamic-upower-show-filter](https://github.com/GakkiOvO/bili-dynamic-upower-show-filter/raw/main/bili-dynamic-upower-show-filter.user.js)
3. Tampermonkey 会自己弹出安装页，显示脚本名、版本（当前 1.4.0）和权限，点「安装」
4. 打开并刷新 `https://www.bilibili.com/`，鼠标悬停顶部「动态」查看效果

> 这条是给等不及商店审核的人用的。脚本头里带了 `@updateURL` / `@downloadURL`，指向这个 Raw 地址，油猴会定期回来查版本号，所以走这条路也能自动升级。
>
> GitHub Raw 有约 5 分钟的 CDN 缓存（`Cache-Control: max-age=300`），刚更新完如果安装页显示的版本号还是旧的，把链接换成 `...user.js?v=1.4.0` 或过几分钟再装。

### 方式三：从油猴面板手动装（离线兜底）

网络拉不了链接、或者只想本地放一份的时候用这个：

1. 点浏览器工具栏的 Tampermonkey 图标 →「管理面板 / Dashboard」
2. 点左上角的「+」（添加新脚本），进入编辑器
3. 把仓库里 `bili-dynamic-upower-show-filter.user.js` 的全部内容粘进去（先 Ctrl+A 删掉模板）
4. Ctrl+S 保存，列表里状态变成「已启用」
5. 面板里的「实用工具 / Utilities → 从 URL 安装 / Install from URL」填 GitHub Raw 链接，效果等同于方式二

### 装完怎么确认

- 管理面板里能看到「B站首页「动态」充电视频显示/过滤」，开关是打开的，版本号 1.4.0
- 首页悬停顶部「动态」：充电专属视频的缩略图右上角有粉色「⚡充电专属」角标，标题前有粉框「充电」标签；普通视频两者都没有
- 点油猴菜单里的「过滤动态充电视频 (已开启/已关闭)」可以切换隐藏 / 恢复

### 只保留一个实例

之前装过旧版本（旧名「B站首页 · 动态弹窗充电专属角标」）的，先去管理面板把旧的删掉再装新的。

> Chrome / Edge 新版如果装完没反应：进 `chrome://extensions`（Edge 是 `edge://extensions`）→ Tampermonkey 的「详情」→ 确认「允许运行用户脚本」已打开。

## 用法

1. 打开 B 站首页，鼠标悬停顶部「动态」
2. 弹窗里充电专属的视频动态：右上角有「⚡充电专属」角标，标题前有「充电」标签
3. 不想看到它们：点浏览器工具栏的 Tampermonkey 图标 → 点「过滤动态充电视频 (已关闭)」→ 变成「(已开启)」，弹窗里该类动态消失；再点一次恢复

## 说明

- `@match https://www.bilibili.com/*`，只在首页生效
- 通过 `MutationObserver` 监听弹窗出现与列表变化，`GM_xmlhttpRequest` 调接口（`@connect api.bilibili.com`）
- 角标 `pointer-events: none`，不影响点击
- 个人自用脚本，按现状提供，不保证长期可用；B 站接口或页面结构变化可能需要跟进修改

## 文件

```
bili-dynamic-upower-show-filter.user.js   # 油猴脚本本体
README.md                                 # 本文件
```
