# Warship Armory · 现代战舰图鉴

> 项目位置：`D:\MW STRAT本地查询`

![Warship Armory 预览](preview.png)

一个可以**输入中文名称查询舰船、武器、飞行器与地图**的本地网站。中文名称、描述、优缺点、历史与模块名取自 [MW Stats 中文版](https://mwstats.info/?lang=zh-hans)，已经抓取并固化到本地，页面加载后无需再请求源站即可搜索。

界面是原生 HTML / CSS / JavaScript，没有前端框架、没有运行时依赖，只需要 Node.js 18+ 启动一个静态服务器。

### 分享数据图示例

![分享数据图示例 · 传说紫色](share-example.png)

![分享数据图示例 · 史诗金色](share-example-gold.png)

### 一键列表与武器对比

![一键列表示例](preview-list.png)

![舰船对比示例 · 可替换武器 / 满级与 0 升级](preview-compare.png)

![移动端对比布局](preview-compare-mobile.png)

### 锁定武器装配舰船

![锁定武器详情](share-locked-example.png)

![飞行器锁定武器](share-aircraft-locked.png)

---

## 快速开始

### Windows：双击

双击项目根目录的 **`一键启动.vbs`**（无控制台窗口）或 **`一键启动.bat`**。它会启动本地服务器并自动打开浏览器，不依赖 DeepSeek Harness 或其他 Agent。

`start.bat` 是传统控制台启动方式；`一键启动.vbs` 会隐藏终端直接打开网站。

### 命令行

```bash
cd "D:\MW STRAT本地查询"
npm start
```

或者不自动开浏览器：

```bash
npm run serve
```

默认地址：**http://127.0.0.1:4317**。如果端口被占用，服务器会依次尝试 `4318`、`4319`……并在终端打印实际地址；浏览器会自动打开实际地址。

> 不需要 `npm install`，项目没有任何 npm 依赖。

---

## 功能

- **中文优先检索**：支持中文名、中文别名、英文名或舷号，例如 `新泽西`、`055`、`锆石`、`鱼叉`、`BB-62`。
- **中文数据**：名称、描述、优缺点、历史信息、武器类型与模块名均来自 MW Stats 简体中文版，并保留英文原名辅助检索。
- **四级搜索**：精确名称 / 前缀编号 / 包含别名 / 拼音与近似容错四级回退；支持「伯克」「boke」「标准6」「SM-6」「MK」「垂发」等输入。
- **完整筛选**：全部 / 舰船 / 武器 / 飞行器 / 地图；按类型、Tier、稀有度、获取方式、子类别、目标、控制方式、国家过滤，支持只看新品和四种排序。
- **按获取方式搜索**：直接输入「市场」「军火商店」「战斗通行证」「黄金美金」等来源词，即可列出所有包含该来源的舰船 / 武器 / 飞行器。
- **完整档案**：中文图片说明、基础参数、战斗数据（基础 / 满配，单位已汉化为节 / 千米 / 秒）、优势与短板、历史背景；舰船 / 飞行器模块优先跳转本站对应武器页，本站没有独立页时进入本站搜索。武器详情和分享图会显示「锁定装配」，同时列出锁定该武器的舰船与飞行器；舰船专属锁定武器已补充进数据库（含 760 个专属锁定模块）。
- **模块互跳**：舰船与飞行器详情里的可安装武器可以直接点击进入武器档案；返回按钮回到原舰船 / 飞行器。
- **地图档案**：14 张对战地图，出生点图层直接叠加在地图底图上，可分别开关常规 / 航母重生点。
- **分享数据图**：任意条目详情右上角「数据图」可生成 1200px 宽、高度自适应的 PNG 档案图，包含完整主要数据、全部武器槽位（含子武器）、获取方式与数据来源；底色随稀有度与 Tier 变化（史诗金 / 传说紫 / 稀有蓝 / 强化绿 / 普通灰），简介文字过长时会自动缩小字号完整排版；支持下载、复制图片、复制页面链接。
- **一键同步**：顶部「同步」按钮会调用本地服务器的同步接口，依次更新舰船 / 武器、飞行器 / 地图、中文详情；完成后自动刷新。首次同步可能需要数分钟。
- **收藏夹**：星标收藏保存在浏览器 `localStorage`，可只看收藏。
- **明暗主题**：夜航（默认）与档案纸两种主题，选择会被记住。
- **稀有度配色**：史诗为金色，传说为紫色。
- **中文译文说明**：MW Stats 中文版中标注为 AI 翻译的内容会被保留，并注明可能存在偏差。
- **深链接**：筛选和详情会写入 URL，可以直接分享 / 收藏某个条目。
- **对比**：舰船 / 武器 / 飞行器均可同种类对比，最多 4 项；武器要求同类型。支持满级 / 0 升级切换，舰船与飞行器的可替换槽位可直接换成同类武器后对比配置。
- **一键列表**：顶部「一键列表」进入独立页面，按获取来源、类型、武器 / 舰船 / 飞行器种类、等级（I / II / III）生成一行一个名称的纯文本列表，可复制或下载 TXT。
- **键盘操作**：按 `/` 聚焦搜索框，`Esc` 关闭详情，卡片可 `Enter` / `Space` 打开。

---

## 数据范围

快照包含：

| 分类 | 数量 |
| --- | ---: |
| 舰船 | 257 |
| 武器 / 模块 | 1561 |
| 飞行器 | 233 |
| 地图 | 14 |
| **合计** | **2065** |
| — 导弹 | 192 |
| — 舰炮 | 173 |
| — 榴弹发射器 | 86 |
| — 鱼雷 | 49 |
| — 自动炮 | 93 |
| — 防空系统 | 208 |

武器既包含 MW Stats 模块列表中的通用模块，也包含只在某艘舰船的可安装模块里出现的**舰船专属模块**。1406 个舰船模块位均已与武器档案建立跳转；同一武器的通用版与舰船专属版会自动归一，避免重复条目。地图描述源站为占位文本，页面会提示查看重生点布局图。

中文文本由 `scripts/localize-zh.js` 抓取并合并；MW Stats 中文版中标注为 AI 翻译的内容可能不准确，请以游戏内文本为准。数据抓取时间写在页面「最后同步」和 `public/data/meta.json` 中。

---

## 更新数据

```bash
# 增量抓取英文数据 + 中文详情（推荐，会复用 .cache）
npm run scrape

# 忽略缓存，全量重抓
npm run scrape:fresh

# 只更新中文详情（不重新抓英文数据）
npm run localize

# 单独更新飞行器与地图
npm run aircraft
```

也可以只重建静态 JSON，不重新请求源站（会优先读取 `.cache`，没有缓存时直接基于现有 `catalog.json` 重建）：

```bash
npm run build-only
```

抓取脚本的行为：

- 先抓列表页发现条目，再抓详情页解析内嵌的 Vue context。
- 并发数为 4，带指数退避重试，属于礼貌抓取；请勿把并发改得过高。
- 舰船 / 武器详情缓存在 `.cache/details/`，飞行器详情缓存在 `.cache/aircraft/`，中文详情缓存在 `.cache/zh/`，图片缓存在 `public/assets/img/`，已存在则跳过。
- 图片会通过 Cloudflare 图片参数请求 640 / 520px JPEG，地图使用 1080px / 2048px WebP，控制本地体积。
- 数据源 HTML 结构变化时，需要同步调整 `scripts/scrape.js` 与 `scripts/scrape-aircraft-maps.js` 中的解析规则。

如果只想补充中文别名：

1. 编辑 `scripts/aliases.js`；
2. 运行 `npm run build-only`。

别名按「完整名称 / 条目 id」精确匹配；找不到时会按名称 token 模糊匹配，因此 `Bismarck` 也能命中 `FGS Bismarck (H-41V)`。中文名称本身也会参与搜索，无需为每艘船单独配置缩写。

---

## 目录结构

```
MW STRAT本地查询/
├─ public/
│  ├─ index.html               # 单页界面
│  ├─ list.html                # 一键列表
│  ├─ assets/
│  │  ├─ app.js                # 搜索、筛选、详情、收藏、对比
│  │  ├─ list.js               # 一键列表逻辑
│  │  ├─ styles.css            # 视觉系统 / 响应式
│  │  ├─ list.css              # 一键列表样式
│  │  └─ img/                  # 本地舰船 / 武器 / 飞行器 / 地图图片
│  └─ data/
│     ├─ catalog.json          # 完整本地数据（页面读取）
│     └─ meta.json             # 来源、更新时间、统计
├─ scripts/
│  ├─ scrape.js                # 舰船 / 武器抓取、解析、图片、构建
│  ├─ scrape-aircraft-maps.js  # 飞行器与地图抓取、图片、并入目录
│  ├─ localize-zh.js           # 抓取 MW Stats 简体中文详情并合并
│  ├─ enrich-slots.js          # 保留每个武器槽位与子武器（分享图使用）
│  ├─ add-locked-modules.js    # 补齐舰船专属锁定武器并建立装配舰船索引
│  ├─ enrich-pinyin.js         # 为名称 / 别名生成拼音搜索字段
│  ├─ sync.js                  # 页面「同步」按钮调用的完整同步流程
│  └─ aliases.js               # 中文别名表
├─ src/worker.js               # Cloudflare Worker 入口（静态资源 + 只读同步接口）
├─ wrangler.toml               # Cloudflare Worker 静态资源配置
├─ server.js                   # 本地零依赖静态服务器 + 一键同步 API
├─ 一键启动.vbs                # Windows 双击启动（隐藏终端）
├─ 一键启动.bat                # Windows 双击启动（控制台）
├─ start.bat                   # Windows 启动脚本
├─ start.sh
└─ package.json
```

`catalog.json` 的关键字段：

```json
{
  "meta": {
    "source": "https://mwstats.info/",
    "generatedAt": "2026-11-28T...",
    "counts": { "total": 2065, "ships": 257, "weapons": 1561, "aircraft": 233, "maps": 14 }
  },
  "items": [
    {
      "key": "s-NewJersey",
      "kind": "ship",
      "name": "USS New Jersey (BB-62)",
      "nameEn": "USS New Jersey (BB-62)",
      "nameZh": "新泽西 (BB-62)",
      "type": "Battleship",
      "typeZh": "战列舰",
      "country": "USA",
      "rarity": "Legendary",
      "tier": "III",
      "aliases": ["新泽西", "新泽西号", "BB-62"],
      "description": "English description ...",
      "descriptionZh": "中文游戏内描述 ...",
      "stats": {
        "health": { "max": 552500, "base": 425000, "maxText": "552 500", "baseText": "425 000", "unit": "" }
      },
      "modules": [
        { "name": "RUR-5B ASROC", "key": "w-RUR5BSROC", "count": 4, "locked": false }
      ]
    }
  ]
}
```

---

## 常见问题

**打开 `index.html` 是空白 / 提示数据库加载失败？**  
浏览器禁止 `file://` 页面直接 `fetch` JSON，请通过 `npm start` / `start.bat` 启动本地服务器后再访问。

**端口被占用？**  
服务器会自动 +1 重试，以终端打印的地址为准；也可以 `PORT=8080 npm start`（Windows PowerShell：`$env:PORT=8080; npm start`）。

**搜索不到某艘新船？**  
源站更新后运行 `npm run scrape`（会依次更新舰船/武器、飞行器/地图、中文详情），然后刷新页面。

**中文名搜不到？**  
在 `scripts/aliases.js` 里加一条映射，再运行 `npm run build-only` 重建（不会覆盖已抓取的中文字段）。

**图片裂了？**  
删除 `public/assets/img/` 中对应文件后重新抓取；或直接运行 `npm run scrape` 补齐。

---

## Cloudflare Worker 部署

仓库已经包含 Cloudflare Worker 静态资源配置：

- 部署命令：`npx wrangler deploy`
- 静态资源目录：`public`
- Worker 入口：`src/worker.js`
- `/api/sync*` 在云端返回只读状态，抓取同步只在本地可用

推送到 `main` 后，Cloudflare 的构建命令使用 `npx wrangler deploy` 即可；项目名示例为 `mw-strat-archive`。

## 声明

- 本项目是非官方的个人资料查询工具，与 MW Stats、Modern Warships 及其发行商没有隶属关系。
- 舰船 / 武器数据、图片和英文描述版权归 **MW Stats** 与游戏权利方所有，请仅用于个人、非商业用途。
- 抓取脚本默认低并发、带重试，请不要高频运行或用于批量再分发。
- 如果 MW Stats 的条款或页面结构发生变化，请以源站为准，并相应调整本项目。
