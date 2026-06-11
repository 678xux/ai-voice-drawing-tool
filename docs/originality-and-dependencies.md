# 原创性与依赖说明

## 原创实现范围

本作品的核心功能均为本项目实现：

- 语音识别编排：`src/voiceController.js`
- 语音反馈：`src/speechFeedback.js`
- 指令解析、容错、复杂指令拆解：`src/commandParser.js`
- Canvas 绘图执行、对象记录、撤销/重做、移动/删除/改样式：`src/canvasEngine.js`
- 页面编排、执行计划、延迟指标、事件流、演示模式：`src/app.js`
- 自动测试：`tests/`
- 本地自检与 CI：`scripts/check.mjs`、`.github/workflows/ci.yml`

## 运行时依赖

运行时不依赖第三方前端框架、绘图库、语音 SDK 或云端大模型。

使用的浏览器原生能力：

- Canvas API：绘制图形、文字、线条和导出 PNG。
- Web Speech API：浏览器语音识别。
- Speech Synthesis API：浏览器语音播报反馈。

浏览器建议：

- Chrome
- Edge

部分浏览器不支持 Web Speech API，页面会显示对应错误状态。

## 开发与测试依赖

开发和测试使用 Node.js。

测试未引入第三方测试框架，使用 Node.js 内置能力：

- `node:assert/strict`
- `node:child_process`

本地验证命令：

```bash
npm run check
```

该命令会执行：

- JavaScript 语法检查
- 解析器测试
- 画布引擎测试
- 语音工作流集成测试

## 复用与外部资源说明

当前版本没有复用历史项目代码片段，没有引入外部图形素材、第三方 UI 模板或在线 API Key。

如后续接入第三方模型、语音服务、素材库或复用历史代码，应在 README、PR 描述和本文件中补充来源、用途和原创部分边界。
