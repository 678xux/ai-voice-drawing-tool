# 开发与 PR 拆分计划

本文件用于配合比赛对 PR 数量、PR 质量、commit 分布和开发过程可追溯性的要求。后续上传到 GitHub/Gitee 后，建议按以下顺序拆分为小 PR，而不是一次性提交全部代码。

## 建议 PR 顺序

1. 项目初始化
   - 添加静态页面入口、基础样式、运行脚本。
   - 验证方式：`npm start` 能打开空白画布页面。

2. Canvas 绘图引擎
   - 添加 `canvasEngine.js`。
   - 支持基础图形、样式、移动最近图形、修改最近图形样式、删除最近图形、撤销、重做、清空和导出。
   - 验证方式：通过临时调试命令或控制台调用绘图动作。

3. 语音识别控制
   - 添加 `voiceController.js`。
   - 支持连续监听、错误提示、权限异常处理。
   - 验证方式：浏览器允许麦克风后能显示识别状态。

4. 指令解析器
   - 添加 `commandParser.js`。
   - 支持复杂指令拆分、数量型绘图拆解、组合图形模板、颜色/位置/尺寸/线宽/形状识别。
   - 验证方式：运行 `npm test`。

5. 应用编排与可观测性
   - 添加识别文本、执行计划、延迟、事件流、画笔状态面板、帮助/状态指令、演示模式、高风险确认和语音播报反馈。
   - 验证方式：说出组合指令后，页面展示拆解结果并执行绘图。

6. 文档与比赛提交物
   - 添加 `README.md`、`docs/design.md`、`docs/originality-and-dependencies.md`、`docs/submission-checklist.md`、PR 模板。
   - 验证方式：README 包含运行方式、测试方式、依赖说明和 demo 视频建议；设计文档包含计划支持、最终实现、未完成原因。

7. CI 与提交前自检
   - 添加 `npm run check` 和 GitHub Actions。
   - 验证方式：本地运行 `npm run check`，上传 GitHub 后查看 CI 是否通过。

8. 线上部署
   - 添加 GitHub Pages 工作流和部署说明。
   - 验证方式：推送 GitHub 后确认 Pages URL 可访问，浏览器允许麦克风后可进入监听。

## Commit 建议

- 每个 PR 至少包含 1 到 3 个小 commit。
- commit 信息建议使用动词开头，例如：
  - `init static app shell`
  - `add canvas drawing engine`
  - `add voice recognition controller`
  - `implement command parser tests`
  - `document supported voice commands`

## README 必填检查

- [ ] 仓库可公开访问。
- [ ] Demo 视频链接可播放。
- [ ] 运行方式清楚。
- [ ] 测试方式清楚。
- [ ] 第三方库或框架依赖已列明。
- [ ] 原创功能部分已说明。

## Demo 视频建议脚本

1. 展示页面打开后自动进入语音监听。
2. 说：“在左上角画一棵树，然后画三个蓝色圆，再设置线宽为十二，再画一个蓝色箭头从左下到右上。”
3. 展示执行计划、延迟、事件流。
4. 说：“写上 AI 语音绘图。”
5. 说：“把最近的图形移动到右下角”，再说：“把最近图形改成红色”。
6. 说：“删除最近图形”，再说：“撤销”。
7. 说：“重做”。
8. 说：“帮助”，再说：“当前状态”。
9. 说：“演示模式”。
10. 说：“清空画布”，再说：“取消”。
11. 说：“背景换成黄色”，最后说：“保存”。
