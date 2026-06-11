# 部署说明

## 本地运行

```bash
npm start
```

打开：

```text
http://127.0.0.1:4173
```

## GitHub Pages

仓库包含 `.github/workflows/pages.yml`。推送到 GitHub 后，该工作流会：

1. 运行 `npm run check`。
2. 上传静态站点文件。
3. 部署到 GitHub Pages。

部署前需要在 GitHub 仓库中启用 Pages：

1. 打开仓库 Settings。
2. 进入 Pages。
3. Source 选择 GitHub Actions。
4. 推送 `master` 或 `main` 分支。

部署完成后，GitHub Actions 会给出 Pages URL。将该 URL 与 demo 视频链接一起补充到 README。

## 注意事项

- Web Speech API 通常需要 HTTPS 或 localhost 环境；GitHub Pages 使用 HTTPS，适合线上演示。
- 浏览器首次访问时需要允许麦克风权限。
- 推荐使用 Chrome 或 Edge。
