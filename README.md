# AI 语音绘图工具

一款纯语音控制的浏览器绘图工具。用户进入页面后允许麦克风权限，即可通过语音指令完成绘图、样式调整、对象移动/删除、复杂指令拆解、撤销、重做、清空与导出。

公开仓库：[https://github.com/678xux/ai-voice-drawing-tool](https://github.com/678xux/ai-voice-drawing-tool)

线上演示：[https://678xux.github.io/ai-voice-drawing-tool/](https://678xux.github.io/ai-voice-drawing-tool/)

## 运行方式

```bash
npm start
```

启动后访问：

```text
http://127.0.0.1:4173
```

推荐使用 Chrome 或 Edge。浏览器首次访问时需要允许麦克风权限，这是 Web 语音识别能力的安全限制。

线上部署说明见 [docs/deployment.md](docs/deployment.md)。

比赛要求验收证据见 [docs/acceptance-report.md](docs/acceptance-report.md)。

设计文档源码见 [docs/design.md](docs/design.md)，可直接提交的 Word 版见 [docs/voice-drawing-design.docx](docs/voice-drawing-design.docx)。

最终提交步骤见 [docs/final-submission-guide.md](docs/final-submission-guide.md)。

## 测试方式

```bash
npm test
```

测试覆盖语音指令解析、复杂指令拆分、形状识别、样式识别、背景设置、未知指令容错，画布引擎的移动/删除/撤销/重做，以及一组语音命令到画布执行的完整工作流。

提交前完整自检：

```bash
npm run check
```

`npm run check` 会执行 JS 语法检查、解析器测试和画布引擎测试。仓库也包含 GitHub Actions 工作流，推送或提交 PR 后会自动运行同样的检查。

## 已实现功能

- 纯语音绘图：用户无需使用鼠标或键盘完成画布创作。
- 连续语音监听：使用 Web Speech API，监听结束后自动重启。
- 指令理解：支持中文为主，兼容少量英文颜色/图形词。
- 识别候选择优：会综合 Web Speech API 返回的多个候选文本，优先执行可解析、少警告的候选结果。
- 复杂指令拆解：可识别“然后、接着、再、同时”等连接词，并拆成多个动作顺序执行；数量型指令如“画三个蓝色圆”会拆成多个绘图动作。
- 组合图形模板：支持“画一棵树”“画一座房子”“画太阳”，会自动拆解为多个基础图形。
- 容错反馈：无法理解的片段不会执行错误动作，会在事件流中提示。
- 语音反馈：执行成功、理解失败和权限异常会通过浏览器语音合成播报。
- 语音辅助：支持“帮助”和“当前状态”，无需键盘鼠标也能了解可用能力和画布状态。
- 演示模式：支持“演示模式”，自动执行一组语音绘图指令，便于录制 demo 视频。
- 绘图能力：圆形、矩形、正方形、椭圆、三角形、星星、爱心、直线、箭头、文字。
- 样式能力：颜色、填充/空心、线宽、尺寸、位置、背景色。
- 编辑能力：移动最近图形、修改最近图形样式、删除最近图形、撤销、重做、清空画布、导出 PNG。
- 高风险确认：清空画布需要继续说“确认清空”，也可以说“取消”。
- 可观测性：界面展示识别文本、执行计划、动作数量、响应延迟、画笔状态和事件流。

## 示例口令

- “画一个红色大圆在左上角”
- “画三个蓝色圆”
- “画五个黄色星星”
- “画一棵树”
- “在左上角画一棵树”
- “画一座房子”
- “右边画太阳”
- “设置线宽为十二，然后画一个蓝色箭头从左下到右上”
- “画一个实心黄色星星在右上角”
- “写上比赛冠军”
- “背景换成灰色”
- “把最近的图形移动到右下角”
- “把最近图形改成红色”
- “把最近图形放大”
- “最近图形线宽为十二”
- “删除最近图形”
- “撤销”
- “重做”
- “清空画布”
- “确认清空”
- “取消”
- “保存”
- “帮助”
- “当前状态”
- “演示模式”

## 项目结构

```text
.
├── index.html
├── src
│   ├── app.js              # 应用编排与状态面板
│   ├── canvasEngine.js     # Canvas 绘图执行引擎
│   ├── commandParser.js    # 语音指令解析与复杂指令拆解
│   ├── speechFeedback.js   # 浏览器语音播报反馈
│   ├── styles.css          # 页面样式
│   └── voiceController.js  # Web Speech API 控制
├── tests
│   ├── engine.test.mjs
│   ├── parser.test.mjs
│   └── workflow.test.mjs
└── docs
    ├── acceptance-report.md
    ├── design.md
    ├── deployment.md
    ├── development-plan.md
    ├── final-submission-guide.md
    ├── originality-and-dependencies.md
    ├── submission-checklist.md
    └── voice-drawing-design.docx
```

## 原创与依赖说明

核心绘图引擎、指令解析器、语音控制编排、语音反馈和界面均为本作品实现。运行时不依赖第三方前端框架或外部绘图库，仅使用浏览器原生 Canvas API、Web Speech API 与 Speech Synthesis API。

开发/运行使用 Node.js 启动本地静态服务；测试使用 Node.js 内置 `assert`。

更完整说明见 [docs/originality-and-dependencies.md](docs/originality-and-dependencies.md)。

## 比赛流程建议

本仓库已包含 `.github/PULL_REQUEST_TEMPLATE.md` 和 `docs/development-plan.md`，用于后续按小 PR 方式提交开发过程。请避免最后一天一次性导入全部代码。

## Demo 视频建议

正式提交前，请将 demo 视频链接补到这里：

```text
Demo 视频：待补充
```

录制时建议覆盖以下流程：

1. 打开应用并允许麦克风权限。
2. 连续说出复杂指令，例如“画一棵树，然后画三个蓝色圆，再写上 AI 语音绘图”。
3. 展示右侧执行计划、延迟、事件流。
4. 使用语音“演示模式”，或手动使用“帮助”“当前状态”“把最近的图形移动到右下角”“把最近图形改成红色”“删除最近图形”“撤销”“重做”“清空画布”“取消”“背景换成黄色”“保存”。
5. 说明设计文档中的已实现和未完成边界。
