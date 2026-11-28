# Andora UI

Andora 设计系统的本地安装包。包含完整的组件目录、布局规范、主题变量、图标、图表、加载动画、示例页面和接入文档。

## 本地安装

在组件库的 `npm/` 目录运行 `npm pack`，然后在使用组件的项目中安装生成的包。

```bash
npm install /path/to/andora-ui-0.2.0.tgz
npm exec -- andora-ui
```

打开 [本地设计系统](http://127.0.0.1:4173/)。可在启动命令前用 `PORT=4174` 指定其他端口。设计系统源码与接入说明位于安装包的 `dist/preview/`。

## 导入独立组件

按钮、输入框、单选下拉框和标签提供 JavaScript 导入入口。其他组件可以在本地预览中查看实现和用法，并按接入说明复用。

在支持 CSS 导入的项目中引入样式。将组件放在 `.andora-ui` 容器内。通过页面根元素的 `data-theme="light"` 或 `data-theme="dark"` 切换主题。浏览器需要支持 CSS `@scope`。

```html
<div class="andora-ui">
  <div id="actions"></div>
  <div id="project-name"></div>
  <div id="environment"></div>
</div>
```

```js
import 'andora-ui/styles.css';
import { renderButton, renderTag, mountInput, mountSelect } from 'andora-ui';

document.querySelector('#actions').innerHTML =
  renderButton({ label: '保存', variant: 'primary' }) +
  renderTag({ label: '草稿', tone: 'brand' });

const name = mountInput(document.querySelector('#project-name'), {
  label: '项目名称', placeholder: '请输入项目名称'
});
const environment = mountSelect(document.querySelector('#environment'), {
  label: '环境',
  options: [
    { label: '生产', value: 'prod' },
    { label: '测试', value: 'test' }
  ],
  value: 'test',
  onChange: value => console.log(value)
});
```

- `renderButton` 支持 `regular`、`primary`、`inverse`、`caution`、`text-button` 以及禁用、小尺寸和提交按钮。
- `renderTag` 支持默认色及 `brand`、`yellow`、`red`、`green`。
- `mountInput` 返回原生 `input`，可监听输入事件。通过 `search: true` 使用搜索输入框。
- `mountSelect` 接受字符串或 `{ label, value }` 作为选项。通过 `searchable: true` 启用选项搜索。实例提供 `getValue()`、`setValue(value)` 和 `reset()`。这两个设置方法更新组件状态，用户选择时触发 `onChange`。
- 移除组件时调用 `destroy()`，清理监听器及下拉浮层。

## 构建

运行 `npm run build` 可从设计系统源码生成 `dist/`。运行 `npm pack` 时会自动构建完整设计系统和独立组件入口。
