# 比赛要求验收证据

本文档用于把比赛题目要求逐条映射到当前实现、文档与验证方式，便于提交前自查和评委快速定位证据。

## 1. 要求覆盖表

| 比赛要求 | 当前实现证据 | 验证证据 |
| --- | --- | --- |
| 用户不能使用鼠标或键盘，仅通过语音指令完成绘图创作 | `src/voiceController.js` 负责连续语音监听；`src/app.js` 接收语音识别结果并驱动绘图、编辑、帮助、状态、清空确认和导出流程；README 的“示例口令”列出完整语音操作路径。 | 启动 `npm start` 后访问 `http://127.0.0.1:4173`，允许麦克风权限，按 README 示例口令完成绘图与编辑。 |
| 指令理解准确性与容错性 | `src/commandParser.js` 对语音文本做标准化、识别候选择优、连接词拆分、颜色/形状/位置/尺寸/线宽槽位提取；未知片段会生成 warning，不会误执行。`src/speechFeedback.js` 会播报理解失败和执行结果。 | `tests/parser.test.mjs` 覆盖基础绘图、样式、未知指令、候选识别纠错、确认/取消、帮助/状态、重复绘图、组合模板。 |
| 语音到绘图操作的响应延迟 | 语音识别返回文本后，解析和 Canvas 绘制均在本地完成；`src/app.js` 在界面中展示延迟指标，便于演示时直接观察。语音播报为异步反馈，不阻塞绘图链路。 | 本地运行应用后，右侧状态面板会显示每次语音指令的响应延迟；`tests/workflow.test.mjs` 验证语音命令到画布动作的执行链路。 |
| 复杂指令拆解与执行能力 | `src/commandParser.js` 支持“然后、接着、再、同时、以及”等连接词拆分；支持“画三个蓝色圆”等数量型指令；支持“画一棵树、画一座房子、画太阳”等组合模板，并可按位置词放置。 | `tests/parser.test.mjs` 验证重复绘图、树/房子/太阳模板和位置化组合图形；`tests/workflow.test.mjs` 验证复杂语音流程执行后画布元素存在。 |
| 实现应用 | 浏览器静态应用由 `index.html`、`src/app.js`、`src/canvasEngine.js`、`src/commandParser.js`、`src/voiceController.js`、`src/speechFeedback.js`、`src/styles.css` 构成。 | `npm start` 启动本地服务；浏览器访问本地页面即可运行。 |
| 额外提交设计文档 | `docs/design.md` 记录目标、架构、计划支持能力、最终实现能力、未完成部分及原因、延迟与容错设计。 | 提交材料中附带 `docs/design.md`。 |
| 原创性与依赖边界 | `docs/originality-and-dependencies.md` 说明核心实现范围、浏览器原生 API、无第三方运行时依赖、无外部素材。 | 提交前确认该文档随仓库公开，并在 README 中保留入口。 |
| 自动化验证与提交质量 | `scripts/check.mjs` 统一运行语法检查、解析器测试、画布引擎测试和工作流测试；`.github/workflows/ci.yml` 在推送或 PR 时自动检查。 | 本地执行 `npm run check`；推送到 GitHub 后查看 Actions 结果。 |
| 线上演示准备 | `.github/workflows/pages.yml` 可部署静态站点到 GitHub Pages；`docs/deployment.md` 记录启用 Pages 的步骤。 | 推送公开仓库后启用 GitHub Pages，并把 Pages URL 与 demo 视频链接补到 README。 |

## 2. 建议提交前最终验证

```bash
npm run check
npm start
```

启动服务后访问：

```text
http://127.0.0.1:4173
```

建议用 Chrome 或 Edge 验证以下语音路径：

1. “画一棵树，然后画三个蓝色圆，再写上 AI 语音绘图。”
2. “设置线宽为十二，然后画一个蓝色箭头从左下到右上。”
3. “把最近图形改成红色。”
4. “帮助。”
5. “当前状态。”
6. “清空画布。”
7. “取消。”
8. “演示模式。”

## 3. 仍需人工完成的外部事项

- 将仓库推送到 GitHub 或 Gitee，并按比赛要求设置公开可访问。
- 如果使用 GitHub Pages，在仓库 Settings 中把 Pages Source 设为 GitHub Actions。
- 录制 demo 视频，并把视频链接补充到 README 的 Demo 章节。
- 如果比赛平台需要压缩包或表单提交，将代码仓库链接、线上演示链接、demo 视频链接和设计文档一起提交。
