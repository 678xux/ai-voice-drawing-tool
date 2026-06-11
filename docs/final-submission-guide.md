# 最终提交指南

本文档用于比赛正式提交前的最后核对。代码、测试、设计文档和提交材料已经在本仓库准备好；公开仓库、线上演示链接和 demo 视频链接需要在外部平台完成后补充。

## 1. 本地已准备内容

- 可运行应用：`index.html` 与 `src/`。
- 设计文档源码：`docs/design.md`。
- Word 版设计文档：`docs/voice-drawing-design.docx`。
- 比赛要求验收证据：`docs/acceptance-report.md`。
- 原创性与依赖说明：`docs/originality-and-dependencies.md`。
- 部署说明：`docs/deployment.md`。
- 提交自检清单与 demo 脚本：`docs/submission-checklist.md`。
- CI 与 Pages 工作流：`.github/workflows/ci.yml`、`.github/workflows/pages.yml`。

## 2. 本地验证命令

```bash
npm run check
npm start
```

启动后访问：

```text
http://127.0.0.1:4173
```

推荐使用 Chrome 或 Edge，并允许麦克风权限。

## 3. 正式提交前必须补齐

1. 将仓库推送到 GitHub 或 Gitee。
2. 确认仓库在比赛截止后可公开访问。
3. 如使用 GitHub Pages，按 `docs/deployment.md` 启用 Pages Source 为 GitHub Actions。
4. 录制 demo 视频，上传到 bilibili、网盘或其他可访问外部平台。
5. 把 demo 视频链接补到 README 的 Demo 章节。
6. 如已部署线上页面，把 Pages URL 补到 README 的运行或 Demo 章节。

## 4. 建议提交材料组合

- 公开仓库链接。
- 线上演示链接，如果已启用 Pages。
- demo 视频链接。
- README。
- `docs/design.md` 或 `docs/voice-drawing-design.docx`。
- `docs/acceptance-report.md`。

## 5. Demo 视频建议口令

建议按以下顺序录制，能覆盖题目关注点：

1. “演示模式。”
2. “画一棵树，然后画三个蓝色圆，再写上 AI 语音绘图。”
3. “设置线宽为十二，然后画一个蓝色箭头从左下到右上。”
4. “把最近图形改成红色。”
5. “给我来点抽象感觉。”
6. “帮助。”
7. “当前状态。”
8. “清空画布。”
9. “取消。”
10. “保存。”

录制时重点展示右侧识别内容、执行计划、响应延迟、事件流和画布变化，并说明设计文档记录了计划支持、最终实现和未完成部分。
