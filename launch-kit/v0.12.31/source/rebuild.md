# 重建 DeepRead 宣发素材

配套版本 v0.12.31，代码提交 2fc0f6e。工程放在 DeepRead 仓库的 `launch-kit/v0.12.31/` 下，命令从该目录执行。Windows 实测环境为 Zotero 10.0.8、Node 22、本机 Chrome、FFmpeg 和 FFprobe。整个演示仅使用本地示例回答和改名预览。

1. 运行 `npm install --prefix ../../build/launch-tools --ignore-scripts playwright-core@1.52.0 twitter-text@3.1.0`。脚本从仓库内的 vendor/marked 加载 Markdown 解析器。
2. 需要重拍时，在 build 目录放入 [PLOS 的 CC BY 论文 PDF](https://journals.plos.org/plosone/article/file?id=10.1371/journal.pone.0029744&type=printable)，文件名 Aiello-2012.pdf，SHA-256 为 `8bdcc8a144fd40a898c5e53a17b25cc36cdbf374b6e1faccd61b4c3253ef4351`。运行 `node source/capture.cjs "C:\Program Files\Zotero\zotero.exe" zh-CN`，再以 en 为末尾参数运行一次。脚本使用 tests/host-smoke.cjs 的隔离库，按 1000×600 的测试窗口捕获。阅读侧栏由插件代码绘制，笔记为保存后的 HTML 预览，浮窗为真实审核组件加示例方案。其余步骤可直接使用交付的截图。
3. 镜头顺序和双语口播稿见 source/story.json。已有 source/audio 下的 WAV 和 timings.json 时可直接离线合成。重新配音前确认定位和口播稿可交给 Edge TTS，使用 Python 3.12 执行 `python -m pip install edge-tts==7.4.2` 和 `python source/speech.py`。普通话用 zh-CN-YunyangNeural，语速 +7%。英语用 en-US-AndrewNeural，语速 +3%。两者音高均为 +0Hz。英文口播用 Deep Reed 辅助发音，字幕保留 DeepRead。每段保留词级时间戳，换稿后须重新生成。
4. 运行 `node source/render.cjs` 渲染镜头和宣传图，再执行 `node source/video.cjs` 合成带字幕成片、短预览、独立语音和字幕。镜头来自实机截图，采用逐步讲解形式，未添加音乐。无声母版位于 build 下对应语言目录。
5. 修改文章用 site 下各语言的 article.md。运行 `node source/pages.cjs` 重建页面，`node source/verify.cjs` 测试页面和帖子，`node source/verify-media.cjs` 核对视频、字幕和图片。需要不同域名时先设置环境变量 SITE_URL，值以斜杠结尾。
6. 更新片长后先同步 index.html、index.md 和渠道章节时间，再用 `python source/package.py` 重建并校验三份交付包。网站使用 https://shalom-lab.github.io/deepread/ 。获准发布时只提交公开文件。master 分支的 GitHub Actions 按 .github/scripts/pages.py 中的清单校验并部署最新版本站点。

## 单独维护产品页

官网沿用 v0.12.31 的双语演示素材。发布版本由 `source/pages.cjs` 中的 `release` 标明，下载入口指向最新正式版。只修改产品页时，重建 HTML 并运行页面测试即可，无需重新录制或合成媒体。

网站从 `site/fonts/` 加载字体及其 OFL 许可。英文标题用 Newsreader，界面文字用 DM Sans，中文标题用 Noto Serif SC 的 700 字重子集。修改中文标题后，可在当前目录用以下命令刷新字库。已提交的字体可直接用于静态部署。

```sh
npm install --prefix ../../build/site-fonts --ignore-scripts @fontsource/noto-serif-sc@6.0.2
python -m pip install fonttools brotli
node source/pages.cjs
python -c "from pathlib import Path; import re; Path('build').mkdir(exist_ok=True); Path('build/headings.txt').write_text(''.join(''.join(re.findall(r'<h[12].*?</h[12]>|<span class=.margin.*?</span>', p.read_text(encoding='utf8'))) for p in Path('site/zh-CN').glob('*.html')),encoding='utf8')"
python -m fontTools.subset ../../build/site-fonts/node_modules/@fontsource/noto-serif-sc/files/noto-serif-sc-chinese-simplified-700-normal.woff2 --text-file=build/headings.txt --flavor=woff2 --output-file=site/fonts/noto-serif-sc-headings.woff2
```

从仓库根目录运行 `python .github/scripts/pages.py build/preview/deepread`，输出目录须为新目录。再运行 `python -m http.server 8080 --bind 127.0.0.1 --directory build/preview`，访问 `http://127.0.0.1:8080/deepread/` 或 `http://127.0.0.1:8080/deepread/zh-CN/`。
