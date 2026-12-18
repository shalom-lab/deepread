# 重建 DeepRead 宣发素材

配套版本 v0.12.31，代码提交 2fc0f6e。工程放在 DeepRead 仓库的 `launch-kit/v0.12.31/` 下，命令从该目录执行。Windows 实测环境为 Zotero 10.0.8、Node 22、本机 Chrome、FFmpeg 和 FFprobe。整个演示仅使用本地示例回答和改名预览。

1. 运行 `npm install --prefix ../../build/launch-tools --ignore-scripts playwright-core@1.52.0 twitter-text@3.1.0`。脚本从仓库内的 vendor/marked 加载 Markdown 解析器。
2. 需要重拍时，在 build 目录放入 [PLOS 的 CC BY 论文 PDF](https://journals.plos.org/plosone/article/file?id=10.1371/journal.pone.0029744&type=printable)，文件名 Aiello-2012.pdf，SHA-256 为 `8bdcc8a144fd40a898c5e53a17b25cc36cdbf374b6e1faccd61b4c3253ef4351`。运行 `node source/capture.cjs "C:\Program Files\Zotero\zotero.exe" zh-CN`，再以 en 为末尾参数运行一次。脚本使用 tests/host-smoke.cjs 的隔离库，按 1000×600 的测试窗口捕获。阅读侧栏由插件代码绘制，笔记为保存后的 HTML 预览，浮窗为真实审核组件加示例方案。其余步骤可直接使用交付的截图。
3. 镜头顺序和双语口播稿见 source/story.json。已有 source/audio 下的 WAV 和 timings.json 时可直接离线合成。重新配音前确认定位和口播稿可交给 Edge TTS，使用 Python 3.12 执行 `python -m pip install edge-tts==7.4.2` 和 `python source/speech.py`。普通话用 zh-CN-YunyangNeural，语速 +7%。英语用 en-US-AndrewNeural，语速 +3%。两者音高均为 +0Hz。英文口播用 Deep Reed 辅助发音，字幕保留 DeepRead。每段保留词级时间戳，换稿后须重新生成。
4. 运行 `node source/render.cjs` 渲染镜头和宣传图，再执行 `node source/video.cjs` 合成带字幕成片、短预览、独立语音和字幕。镜头来自实机截图，采用逐步讲解形式，未添加音乐。无声母版位于 build 下对应语言目录。
5. 修改文章用 site 下各语言的 article.md。运行 `node source/pages.cjs` 重建页面，`node source/verify.cjs` 测试页面和帖子，`node source/verify-media.cjs` 核对视频、字幕和图片。需要不同域名时先设置环境变量 SITE_URL，值以斜杠结尾。
6. 更新片长后先同步 index.html、index.md 和渠道章节时间，再用 `python source/package.py` 重建并校验三份交付包。网站使用 https://shalom-lab.github.io/deepread/ 。获准发布时只提交公开文件。master 分支的 GitHub Actions 按 .github/scripts/pages.py 中的清单校验并部署最新版本站点。
