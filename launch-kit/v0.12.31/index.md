# DeepRead v0.12.31 双语宣发包

[素材导航](index.html) · [下载入口](https://github.com/shalom-lab/deepread/releases/tag/v0.12.31) · [X 发布说明和图片替代文字](copy/x-media.md)

项目基于提交 2fc0f6e。产品定位为 Zotero 内的 AI 辅助文献阅读。先通过阅读侧栏理解方法、追问结果和核对原文，最后用浮窗演示文献整理。预设仅用于复用常见提问。

| 成品 | 中文 | English | 验收 |
|---|---|---|---|
| 产品页 | [中文](site/zh-CN/index.html) | [Product page](site/index.html) | 已在本机 Chrome 验收 |
| 完整文章 | [中文](site/zh-CN/article.html) | [Article](site/en/article.html) | 已在本机 Chrome 验收 |
| 图文源稿 | [中文](site/zh-CN/article.md) | [Article source](site/en/article.md) | 已生成并核对 |
| 配音视频 | [中文](site/zh-CN/demo.mp4) | [Narrated video](site/en/demo.mp4) | 已检查媒体与时间轴 |
| 短预览 | [中文](site/zh-CN/preview.mp4) | [Short clip](site/en/preview.mp4) | 已检查媒体与时间轴 |
| X 主帖 | [中文](site/zh-CN/x-post.txt) | [X post](site/en/x-post.txt) | 加权长度已校验 |
| 四条串帖 | [中文](site/zh-CN/x-thread.md) | [Thread](site/en/x-thread.md) | 加权长度已校验 |
| 渠道文案 | [中文](copy/zh-CN.md) | [Channel copy](copy/en.md) | 已生成并核对 |
| 口播稿 | [中文](site/zh-CN/narration.txt) | [Narration](site/en/narration.txt) | 已生成并核对 |
| 独立语音 | [中文](site/zh-CN/voice.wav) | [Voice track](site/en/voice.wav) | 已检查媒体与时间轴 |
| 字幕 | [中文](site/zh-CN/captions.srt) | [Captions](site/en/captions.srt) | 已检查媒体与时间轴 |
| 网页字幕 | [中文](site/zh-CN/captions.vtt) | [WebVTT](site/en/captions.vtt) | 已检查媒体与时间轴 |
| 阅读器 | [中文](site/zh-CN/reader.png) | [Reader](site/en/reader.png) | 已生成并核对 |
| 提问 | [中文](site/zh-CN/question.png) | [First question](site/en/question.png) | 已生成并核对 |
| 追问 | [中文](site/zh-CN/follow.png) | [Follow-up](site/en/follow.png) | 已生成并核对 |
| 表 4 | [中文](site/zh-CN/result.png) | [Table 4](site/en/result.png) | 已生成并核对 |
| 笔记 | [中文](site/zh-CN/note.png) | [Saved note](site/en/note.png) | 已生成并核对 |
| 浮窗整理 | [中文](site/zh-CN/organize.png) | [File review](site/en/organize.png) | 已生成并核对 |
| 分享图 | [中文](site/zh-CN/social.png) | [Social card](site/en/social.png) | 已生成并核对 |
| 视频封面 | [中文](site/zh-CN/cover.png) | [Cover](site/en/cover.png) | 已生成并核对 |
| 竖版海报 | [中文](site/zh-CN/portrait.png) | [Portrait](site/en/portrait.png) | 已生成并核对 |
| 功能图 | [中文](site/zh-CN/feature.png) | [Feature](site/en/feature.png) | 已生成并核对 |

## 验收记录

- **原文**　[Aiello AE, Perez V, Coulborn RM, Davis BM, Uddin M, Monto AS. PLOS ONE 7(1), e29744, 2012.](https://doi.org/10.1371/journal.pone.0029744) © 2012 Aiello et al.，原文 CC BY。题录、原文截图及数据源自该论文。图表内容经中英转述。按 PDF 第 1、2 页核对试验设计，按第 6 页表 4 核对联合干预与对照组的调整后率比及区间。
- **实机**　Windows 上的 Zotero 10.0.8，中英文独立临时库。演示用真实 PDF，对话回答与浮窗改名建议为预编示例，未调用在线问答模型，未执行改名。笔记内容来自实际保存的子笔记，使用 HTML 预览。视频以实机分步截图和重点框选讲解。
- **声音和画面**　Edge TTS 普通话 zh-CN-YunyangNeural（语速 +7%）和英语 en-US-AndrewNeural（语速 +3%），音高均为 +0Hz。中文 74.79 秒，英文 70.96 秒。两版均为 1920×1080，H.264 / AAC，分别 20 段字幕。短预览 1280×720。已做完整解码、音画时长、字幕顺序、SRT 与 VTT 对齐检查，并抽帧和试听。字幕按 Edge TTS 词级时间戳定位。独立 WAV 为单声道旁白。
- **网站**　中英文产品页和文章页通过 Chrome 1440 及 390 像素宽度实测。检查了语言切换、分享弹窗、五步演示、FAQ、视频播放和页面本地引用。[英文站](https://shalom-lab.github.io/deepread/) 和 [中文站](https://shalom-lab.github.io/deepread/zh-CN/) 由 GitHub Actions 发布。Pages 按清单部署 48 个文件，渠道文案和制作脚本不进入网站。分段音频、无声母版与打包缓存保存在本地。
- **发帖**　用 twitter-text 3.1.0 核对链接及正文加权长度。中文主帖 183，串帖依次 155、131、139、137。英文主帖 235，串帖依次 191、159、226、196。未发布到 X 或其他社交平台。
- **README**　仓库根目录的 README.md 与 README_zh.md 已同步更新。发布包附有独立副本，案例和截图使用包内相对链接。此次宣发沿用 v0.12.31。
