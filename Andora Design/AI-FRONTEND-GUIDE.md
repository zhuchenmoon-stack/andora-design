# Andora 设计系统 AI 前端接入说明

## 置顶规则 · AI 页面开发前必读

使用 Andora 设计系统设计或实现页面前，按以下顺序完成三步。

1. **先读取布局。** 了解页面结构、排版和间距，读完「布局」中的基础规范与间距规范。[布局](index.html?view=layout)
2. **再读取颜色 token。** 核对语义颜色及浅色、深色主题的取值。[颜色变量](index.html?view=tokens) · [tokens.css](tokens.css)
3. **必须完整、逐项遍历整个组件库。** 浏览「通用组件」「内容展示」「智能体对话」「加载动画」和「节点」的全部条目，确认有哪些组件及变体可复用。[通用组件](index.html?view=components) · [内容展示](index.html?view=data-display) · [智能体对话](index.html?view=agent-components) · [加载动画](index.html?view=loading-animations) · [节点](index.html?view=nodes)

完成以上三步后再开始页面设计或实现。**表格和表单默认填满所在容器的可用宽度，并随容器伸缩。** 接入规则见 [表格和表单](#表格和表单)。

使用目标项目已有的框架和目录约定。这里的原生 HTML、CSS 和 JavaScript 是可运行的参考实现，为 React、Vue、Angular、Svelte、Next.js 和 Nuxt 等项目提供设计变量、组件结构、交互和素材。接入后的通用组件放在目标项目的共享组件层，页面只传入业务数据和操作。

## 预览与开发约定

- 同时遵守目标项目的开发约定和本目录的项目约定。[AGENTS.md](AGENTS.md)
- 可直接打开预览，也可在本目录运行 `npm start` 后访问本地页面。用 `theme=light` 或 `theme=dark` 查看对应主题。[预览入口](index.html)
- 遍历目录后，按任务定位要复用的组件、状态和图标。任务附有 Figma 设计稿时，按当前画板及组件变体核对视觉，从相应 HTML 示例确认交互。[组件说明与 Figma 映射](components.json) · [图标清单](icons.json)

## 按需要复用

下表的路径相对于本说明所在目录。

| 需求 | 已有实现 |
| --- | --- |
| 主题、间距、字号、圆角和动效 | `tokens.css`、`spacing.css`、`foundation-tokens.css` |
| 按钮、输入、开关、卡片 | `component-catalogue.js/css` 中的 `catalogueButton`、`catalogueField`、`catalogueSwitch`、`catalogueContentCard`。输入行为见 `wireCatalogueField` |
| 带图标复制按钮 | 用 `copyButtonText` 写入剪贴板。成功后在原位置、以原尺寸显示图标库的「勾选」，2 秒后恢复。再次复制成功会重新计时 |
| 下拉选择、操作菜单、顶部筛选 | `select-components.js/css` 中的 `selectControl` 和 `createSelect`，以及 `action-menu.js/css`、`top-filters.js/css` |
| 页眉、侧栏和滚动布局 | `index.html`、`styles.css`、`page-layout.js/css`，导航项见 `renderSidebarNavItem` |
| 弹窗、对话框和抽屉 | `app.js` 中的 `modalMarkup`、`openConfirmation`、`createDrawer`，搭配对应样式 |
| 表格和翻页 | `table-components.js/css`、`pagination-components.js/css` |
| 信息条和重要信息条 | `info-bar.js/css` 中的 `renderInfoBar`、`renderImportantInfoBar` 和 `wireInfoBar` |
| SPL 语句容器 | `code-container.js/css` 中的 `renderSplContainer` 和 `wireSplContainers` |
| 事件时间线 | `component-catalogue.js/css` 中的 `renderEventTimeline`。按时间顺序传入含 `time`、`title` 的事件，可提供 `dateTime` 和 `description`。用 `problem: true` 标记问题节点。时间线填满可用宽度，空间不足时在组件内横向滚动 |
| 数据卡片和图表 | `data-card.js/css`、`charts.js/css`、`series-charts.js`、`chart-axes.js`、`chart-tooltip.js`、`chart-colors.css`。饼图和环图共用 `renderPieChart` |
| 图标和插画 | `icons.json`、`icon-catalog.js`、`assets/`。按图标名定位现有 SVG |

## 迁移到目标框架

- **先查目标项目的共享组件。** 已有匹配的组件时直接复用。缺少某种尺寸、状态或内容位置时，给共用组件增加必要参数。首次迁移时，参考上表把原有渲染结构做成框架组件，再接入页面。
- **复用样式和变量。** 按 `index.html` 的相对顺序引入需要的样式，保留选择器依赖的类名、父子结构及状态属性。目标应用已有全局样式时，在设计系统的使用范围内检查级联。浅色和深色通过 `data-theme="light"` 或 `data-theme="dark"` 切换，弹窗、对话框和抽屉的遮罩使用 `--color-overlay-bg`。图表配色独立于界面主题。
- **把状态和事件交给框架。** 从原有渲染函数和交互脚本提取可复用逻辑，用框架的属性、事件和生命周期管理状态。需要沿用命令式接口时，在组件挂载后初始化，并在卸载时清理监听器、观察器和浮层。整页入口脚本用于查看参考实现。弹出到组件树外的下拉框或弹窗也要继承主题变量。
- **保留可访问性和素材。** 沿用语义元素、键盘操作、焦点反馈及相关 `aria-*` 属性。图标沿用已有 SVG，并检查素材路径和深浅主题染色。采用原有 `data-ink` 机制时，同时保留对应的 SVG 滤镜定义。
- **按页面实际需求组装。** 侧栏和页眉复用公共布局，悬停侧栏浮在内容上方，开关前后右侧内容位置和宽度一致。图表用传入的数据渲染，参考页中的样例比例只用于演示。

例如，迁移一个带搜索和状态筛选的表单时，先检查目标项目的搜索框和下拉框。需要新增封装时，用 `catalogueField('search', …)` 对照输入、清空和聚焦状态，用 `selectControl` 与 `createSelect` 对照下拉结构、选中状态和键盘行为。把封装后的组件放到共享层，由表单传入当前查询条件并处理变更。

## 页面布局规则

### 表格和表单

- **宽度由页面布局决定。** 表格和表单填满所在工作区、卡片、抽屉或栅格列的可用宽度。组件库画板和预览尺寸只作为参考。接入时检查组件及其各层包裹，移除限制伸缩的示例 `width` 和 `max-width`。设计明确要求限制宽度时，由页面或容器设置 `max-width`，组件仍可在较窄的空间内收缩。
- **表格外框随容器伸缩。** 内容列分配剩余空间，勾选、状态和操作列可按需定宽。窄容器放不下全表时，保留列的可读最小宽度，在表格内部横向滚动，避免撑宽整个页面。
- **正文行随内容增高。** 默认、横向滚动和批量操作表格共用 40px 的表头和正文最小行高。「名称」「分类」「内容」使用 14/22px 文字和 8px 上下留白，长文字在列内换行。固定列、状态和操作与同一行一起增高。
- **表单字段随所在列伸缩。** 文本输入框、下拉框和文本域等填满各自字段列，按钮、开关可按内容或组件规格定宽。多列表单在空间不足时换行或改为单列。可用 `width: 100%`、`min-width: 0`，以及网格列的 `minmax(0, 1fr)` 实现这些行为。

### 描边选项卡（Underline Tabs）

- **在容器内与内容对齐。** 放入侧栏（`.ds-drawer`）、卡片（`.ds-content-card`）或弹窗正文（`.ds-modal-body`）顶部时，描边选项卡保留所在容器的左右内边距，不要通过负 `margin-inline` 把底部分割线撑满到容器边缘，让选项卡文字与底线左右两侧都和下方内容区域严格对齐。
- 复用 `catalogueTabs({ underline: true, … })` 与 `.tabs.tabs-underline` 自带的 `inset 0 -1px var(--bg-card-border)` 底线；需要铺满内容区宽度时仅设置 `.tabs-underline { width: 100%; }`。

### 筛选栏

筛选字段按可用空间伸缩，「重置」「搜索」保留按钮变体的最小宽度，并按图标和文案定宽。按实际字段数量排布，给字段分配弹性列，给操作按钮分配内容宽度的列。窄屏可以换行，按钮继续按内容定宽。原版[告警列表](index.html?view=threat-alerts)有四个筛选字段和两个按钮。只有一个搜索框时，可用 `grid-template-columns: minmax(0, 1fr) max-content max-content` 组成三列。

### 一级与二级页眉

一级页眉高 56px，固定在顶部，显示当前页面的标题或面包屑，以及「智能助手」。侧栏收起时，标题区紧邻侧栏开关。默认二级页眉高 48px，由工作区（`.workspace`）的滚动驱动。手势向上拉、内容上移时，二级页眉向上收起。反向滚动时，二级页眉跟随滚动重新露出。回到顶部后，它回到初始位置。

| 工作区状态 | 页眉下缘 |
| --- | --- |
| 位于顶部 | 一级页眉下缘平齐，侧栏展开时保留右侧描边 |
| 已滚离顶部 | 一级页眉底部叠加 `--bg-card-border` 与阴影 |
| 二级页眉在滚动中浮在内容上方 | 二级页眉显示 `--shadow-header` 阴影 |

接入时复用 [`page-layout.css`](page-layout.css) 和 [`page-layout.js`](page-layout.js) 的样式与滚动逻辑。按 [`index.html`](index.html) 保留 `.app-shell > .workspace > .page-header` 的结构及滚动条节点，加载 `breadcrumbs.js`、`vertical-scrollbar.js` 后再加载 `page-layout.js`。通过 `pageLayout.registerView()` 注册一级页眉的面包屑和页面操作。有专用二级页眉的页面使用 `leading` 配置。使用 `pageLayout.showView()` 初始化或切换视图。迁移到其他框架时，按相同的工作区滚动方向、页眉偏移和可见状态联动描边与阴影。

配置 `scrollHeaderWithContent: true` 的页面，二级页眉随内容一起滚动，回到页眉所在位置时才重新进入视野。工作区滚离顶部后，阴影由一级页眉承接。

## 交付前检查

- 从目标项目的实际入口打开页面，核对组件尺寸、间距、图标、主题和窄窗口布局。
- 分别在宽、窄容器中检查表格和表单，确认它们填满各自的可用宽度，输入类字段随列伸缩。空间不足时，检查表格是否在内部滚动、表单是否按需换行或变为单列，以及页面是否出现横向溢出。
- 在宽屏和窄屏检查筛选栏，确认操作按钮按内容定宽。验证工作区的顶部、向上拉收起、反向滚动和返回顶部，核对二级页眉的位置，以及一级和二级页眉下缘的描边与阴影。
- 按任务核对默认、悬停、聚焦、选中、禁用、报错等适用状态，验证键盘导航、浮层关闭和焦点恢复。
- 在最终说明列出复用了哪些组件、变量和素材，哪些部分按目标框架做了封装，以及实际验证结果。

## 给 AI 的任务模板

把本说明和设计系统目录放到 AI 能读取的工作区，再把方括号里的内容换成自己的任务。

```text
先读取 Andora 设计系统的 AI-FRONTEND-GUIDE.md 和目标项目的开发约定。
按置顶规则依次读取布局、颜色 token，再完整逐项遍历组件库，包括通用组件和内容展示。
使用 [框架或目标项目现有框架] 实现 [页面或组件]。
设计参考为 [Figma 链接、截图或设计系统预览页]，业务数据和交互要求为 [简述]。
先找到匹配的共享组件、样式、主题变量和素材，再用目标框架完成接入。
让表格和表单填满所在容器的可用宽度，并验证窄容器下的表格滚动与表单换行。
从实际页面入口验证视觉、深浅主题、窄窗口和适用交互，说明复用来源及验证结果。
```
