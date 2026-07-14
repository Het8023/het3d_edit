# 3D 场景编辑器

基于 Vue 3、Element Plus、IndexedDB 和 `het3d` 组件库实现的 3D 场景编辑与预览工具。项目支持本地场景管理、模型资源放置、对象属性编辑、数据绑定、交互事件、HTTPS 数据轮询和 Mock 数据测试。

## 技术栈

- Vue 3
- Vue Router
- Element Plus
- Remix Icon
- Dexie / IndexedDB
- Axios
- Monaco Editor
- Vite
- `het3d` 依赖，内部封装 Babylon.js 场景渲染与交互能力

## 环境要求

项目通过 npm 安装 `het3d`，不再依赖本地同级目录中的源码包。

`package.json` 中的依赖配置示例：

```json
"het3d": "^0.2.1"
```

后续如果 `het3d` 发布了新版本，更新版本号后重新执行 `npm install`。

## 快速开始

安装依赖：

```bash
npm install
```

启动开发服务：

```bash
npm run dev
```

生产构建：

```bash
npm run build
```

本地预览构建结果：

```bash
npm run preview
```

## 路由

- `/`：项目主页，管理本地场景项目。
- `/editor/:projectId`：场景编辑页。
- `/preview/:projectId`：场景预览页。

## 主要功能

### 项目管理

主页使用 IndexedDB 保存本地项目数据，支持：

- 初始化默认项目和默认场景。
- 创建场景项目。
- 编辑项目名称和标签。
- 按名称搜索、按标签筛选、按更新时间/创建时间/名称排序。
- 删除项目。
- 删除本地数据库并重新初始化。
- 打开编辑页或预览页。

### 场景编辑

编辑页由顶部工具栏、左侧资源面板、中间 3D 画布和右侧属性面板组成。

支持能力：

- 平移、旋转、缩放对象。
- 导入 `.glb` / `.gltf` 模型。
- 放置基础几何体、本地 GLB 模型、图标和图片资源。
- 编辑对象位置、旋转、缩放、材质、显示状态等属性。
- 管理场景结构树。
- 配置画布背景、网格、坐标轴、灯光和相机。
- 保存场景到 IndexedDB。
- 生成并保存项目缩略图。

### 数据绑定

对象可配置 `dataBindings`，绑定数据会同步到对象同名字段。

设备绑定数据来源为：

```text
src/mock/tree.js
```

当前设备 Mock 数据会补齐：

- `identifier`
- `dataPropertyList`

绑定数据的核心字段包括：

```js
{
  id: "deviceId-identifier",
  displayName: "",
  propName: "",
  type: "text",
  value: "",
  binding: {
    deviceId: "",
    deviceName: "",
    deviceNo: "",
    identifier: "",
    propertyId: "",
    propertyName: ""
  }
}
```

### 对象事件

对象事件保存在对象的 `events` 数组中。

当前支持触发类型：

- `leftClick`：鼠标左键单击。
- `leftDoubleClick`：鼠标左键双击。
- `valueChange`：绑定值变化。

当前支持动作类型：

- `customFunction`：执行自定义 JavaScript。
- `devicePopover`：打开设备弹窗。
- `modelExplode`：执行模型展开或收起。

自定义事件代码运行时会提供 `context`，包含：

- `object`
- `object3d`
- `event`
- `trigger`
- `scene`
- `camera`
- `controls`
- `BABYLON`
- `het3d`

值变化事件的变化明细位于：

```js
context.trigger.changes;
```

对象事件只在预览态执行。

## HTTPS 与 Mock 数据

场景级 `httpsConfig` 用于配置数据轮询：

```js
{
  enabled: false,
  useMockData: false,
  method: "GET",
  url: "",
  headers: "{}",
  query: "{}",
  body: "{}",
  processor: "function handleMessage(e) { ... }",
  intervalSeconds: 10
}
```

### HTTPS 模式

当 `useMockData = false` 时使用 HTTPS 配置。

要求：

- `enabled = true`
- `url` 不为空

系统会按 `intervalSeconds` 定时请求，并通过 `processor` 将响应处理为：

```js
[{ dataId: "device-001-device-001", value: 42 }];
```

### Mock 模式

当 `useMockData = true` 时使用 Mock 数据。

Mock 数据来源：

```text
src/mock/data.js
```

处理规则：

- 只处理包含 `dataId` 且包含 `value` 的记录。
- 输出 `dataId` 格式为 `dataId-dataId`。
- 如果 `value` 可转为数字，输出值为 `Number(value) + 随机数(1-100)`。
- 每 5 秒轮询更新一次。
- 每次更新会在浏览器控制台打印处理后的 `Mock binding data`。

Mock 模式不依赖 `enabled` 和 `url`。

## 预览页

预览页加载顺序：

1. 优先读取编辑页打开预览时写入的场景快照。
2. 快照不存在时，从 IndexedDB 读取项目场景。

预览页会根据 `httpsConfig` 启动 HTTPS 或 Mock 轮询。数据变化后通过 `SceneCanvas.setValue()` 写入对象绑定字段，并触发 `het3d` 内部的 `valueChange` 事件。

## 默认场景

默认场景定义在：

```text
src/defaultScene.js
```

首次进入项目且 IndexedDB 没有数据时，会写入默认项目和默认场景。

当前默认场景包含：

- 一个默认立方体。
- 数据绑定字段 `a`。
- Mock 数据开关默认开启。
- 一个 `valueChange` 事件，根据 `a > 50` 切换材质颜色。

## 目录结构

```text
src
├── components
│   ├── editor
│   │   ├── dialogs
│   │   └── tabs
│   ├── home
│   └── scene
├── config
├── mock
├── router
├── services
├── utils
├── views
├── App.vue
├── defaultScene.js
├── main.js
└── styles.css
```

关键文件：

- `src/views/HomeView.vue`：项目主页。
- `src/views/EditorView.vue`：场景编辑页。
- `src/views/PreviewView.vue`：场景预览页。
- `src/components/SceneCanvas.vue`：`het3d` 画布封装。
- `src/services/db.js`：IndexedDB 数据服务。
- `src/utils/sceneObjects.js`：场景对象、资源和归一化工具。
- `src/utils/httpsSceneData.js`：HTTPS 配置、响应处理和数据绑定工具。
- `src/mock/tree.js`：设备绑定 Mock 树。
- `src/mock/data.js`：轮询 Mock 数据。

## 本地数据

IndexedDB 数据库名称：

```text
ThreePlacementEditorDB
```

主要 stores：

```text
projects: id, name, createdAt, updatedAt
scenes: id, projectId, updatedAt
assets: id, type, name, createdAt, updatedAt
tags: id, name, createdAt
```

如需重置本地数据，可在主页点击“删除本地数据库”。

## 常见问题

### 更新 `het3d` 后当前项目没有变化

确认 `package.json` 中的 `het3d` 版本号已经更新，然后重新安装依赖：

```bash
npm install
```

如果开发服务正在运行，重新启动 `npm run dev`。

### Mock 开关开启后没有数据变化

检查：

- 对象是否已配置数据绑定。
- 绑定 ID 是否能匹配处理后的 `dataId-dataId`。
- 浏览器控制台是否打印 `Mock binding data`。
- 预览页是否使用了最新编辑页快照。

### 值变化事件没有执行

值变化事件只在预览态执行。确认事件触发类型为 `valueChange`，并且数据更新通过绑定字段写入对象。
