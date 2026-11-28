# 日志 AI · 原始动画与三态组件

默认状态采用用户提供的 `log-ai-dot.svg` 的轮廓、渐变、分组和 CSS 动画。原始文件完整保存在 `../assets/ai-dot/log-ai-dot.svg`，未修改内容；运行中和输入中表情通过独立分组叠加。

## 使用

```html
<script src="components/log-ai-dot.js"></script>
<log-ai-dot id="assistant-dot" state="default"></log-ai-dot>
<script>
  const dot = document.getElementById('assistant-dot');
  dot.state = 'typing';     // 输入中
  dot.state = 'searching';  // AI 运行中
  dot.state = 'default';    // 默认
</script>
```

也可以用 `setAttribute('state', 'searching')` 切换。默认显示尺寸为 32 × 32px，通过 `style="--ai-dot-size:48px"` 修改。组件使用 Shadow DOM，样式不会污染所在页面，多实例可独立切换。

## 动效

| 状态 | 基准表情 | 轻动画 |
| --- | --- | --- |
| default | 正面微笑 | 原始 4 秒浮动与呼吸周期，Y 位移 ±0.7px、缩放从 1.015/.985 到 .985/1.015 |
| searching | 眼睛下移 9 个 viewBox 单位，嘴巴隐藏 | 3.2 秒左右扫视周期，轻微点头 |
| typing | 面部右移 7、上移 1 个单位，右眼变窄 | 注视右侧，微小视线移动 |

三个状态共用原始 CSS 浮动和呼吸动画。默认状态每 2 秒眨眼一次，运行中和输入中每 6.4 秒眨眼一次。各状态单次眨眼约 256ms，最小眼睛高度为 12%。hover 时表情上移 1.3px，过渡 0.25 秒。三态切换采用临界阻尼弹簧，主要位移约 320ms 完成 95%，约 450ms 完成 99%。

默认状态直接使用原始 SVG 的自动浮动和呼吸效果，不响应点击或按压；保留每 2 秒眨眼和三态平滑切换。

`paused` 属性会暂停原始动画。系统开启减少动态效果时采用原始 SVG 的静态表现并停用 hover 过渡；移出可见区域、后台页面以及卸载后暂停绘制，回到可见区域后继续。

## 文件

- `log-ai-dot.js`：可复用组件，零第三方依赖。
- `../assets/ai-dot/log-ai-dot.svg`：用户提供的完整原始动画。
- `../assets/ai-dot/`：另保留此前的三份静态状态 SVG。

适用于支持 Custom Elements、Shadow DOM、IntersectionObserver 的现代浏览器。页面若采用严格 CSP，需要允许该组件脚本及其 Shadow DOM 样式。
