// Run from launch-kit/v0.12.31. The captures stay tied to their original version.
const fs = require("node:fs");
const marked = require("../../../vendor/marked/marked.umd.js");
const repo = "https://github.com/shalom-lab/deepread";
const paper = "https://doi.org/10.1371/journal.pone.0029744";
const download = repo + "/releases/latest";
const site = process.env.SITE_URL || "https://shalom-lab.github.io/deepread/";
const release = "v0.13.1";
const icons = {
  share: '<path d="M12 15V3m-5 5 5-5 5 5M5 12H3v9h18v-9h-2"/>',
  down: '<path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/>',
  play: '<circle cx="12" cy="12" r="9"/><path d="m10 8.5 5.5 3.5-5.5 3.5z" fill="currentColor" stroke="none"/>',
  copy: '<rect x="8" y="8" width="12" height="13" rx="2"/><path d="M15 5V3H4v13h1"/>',
  zoom: '<path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"/>',
  arrow: '<path d="M4 12h16m-6-6 6 6-6 6"/>',
  globe: '<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>'
};
const icon = name => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`;
const esc = s => s.replaceAll("&","&amp;").replaceAll('"',"&quot;").replaceAll("<","&lt;");
const underline = '<svg viewBox="0 0 320 18" preserveAspectRatio="none" aria-hidden="true"><path fill="currentColor" d="M2 14Q114 -8 311 7Q324 10 314 12Q136 4 8 18Q-1 18 2 14Z"/></svg>';
const marginArrow = '<svg viewBox="0 0 85 58" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 3C8 29 38 52 80 45m-14-9 15 9-13 10"/></svg>';

for (const lang of ["en", "zh-CN"]) {
  const zh = lang === "zh-CN", t = (cn, en) => zh ? cn : en;
  const dir = "site/" + lang + "/";
  const article = fs.readFileSync(dir + "article.md", "utf8");
  const guide = repo + "/blob/master/" + t("README_zh.md","README.md");
  const steps = [
    ["question", t("确认附件，提出问题","Choose the PDF"), t("在右侧勾选要发给模型的文件。问清随机分组的单位，并请模型给出页码。","Check the files you want to send. Ask what the trial randomized and request a page reference.")],
    ["answer", t("回到原文核对","Check the methods"), t("翻到第 2 页。研究招募了 1,178 人，随机分组的是 37 个住宿单元。","Turn to page 2. The trial enrolled 1,178 people and randomized 37 residence houses.")],
    ["follow", t("在同一篇里追问","Ask a follow-up"), t("继续问表 4 中口罩联合手卫生组与对照组的差异，明确要看实验室确诊的流感。","Ask about masks plus hand hygiene versus control in Table 4. Specify laboratory-confirmed influenza.")],
    ["result", t("核实数字的含义","Read the interval"), t("第 6 页的调整后率比是 0.57，95% 置信区间为 0.26–1.24。区间包含 1，这项比较未达到统计学显著性。","On page 6, the adjusted rate ratio is 0.57. The 95% interval of 0.26–1.24 includes 1, so the difference was not statistically significant.")],
    ["note", t("把核实的回答存为笔记","Keep the checked answers"), t("勾选两条回答，点「存为笔记」。下次打开这条文献，就能在子笔记里看到方法和结果。","Select both answers and choose Save to Note. The design and result now sit together in a child note under the paper.")]
  ];
  const workflows = [
    [t("做综述","Literature review"), t("每篇都问同一组问题","Ask the same questions across papers"),
      t("把常用问题存为预设，用图钉固定在阅读侧栏。打开下一篇，点标签就能发送，当前草稿会保留。","Pin a preset above the reading panel input. Click it on the next paper to send the same question without losing your draft."),
      t("请按研究设计、样本量、主要结局和随访时间提取信息。逐项标出页码，未报告的写「未报告」。","Extract study design, sample size, primary outcome and follow-up duration. Cite pages for each and mark missing fields as not reported."), "tag"],
    [t("读图表","Figures & tables"), t("只看需要核实的那一页","Inspect one page at a time"),
      t("在 Zotero 中打开 PDF，在浮窗指定页码。工具可读取该页文字，支持图像的模型还可查看页图。","Open a PDF in Zotero and specify a page in the floating panel. DeepRead can retrieve its text and send a page image to a compatible model."),
      t("请读取当前 PDF 第 6 页，找出表 4 的结局、对照组和置信区间，按原表顺序列出。","Read page 6 of the open PDF. List the outcomes, reference group and confidence intervals in Table 4 in their original order.")],
    [t("回顾标注","Annotations"), t("沿着自己的高亮回到原文","Revisit the passages you marked"),
      t("在浮窗里按页整理高亮和批注。找到想核实的一条，可以让阅读器跳回标注位置。","Use the floating panel to list highlights and comments by page. Ask the reader to jump to a specific annotation when you need the surrounding text."),
      t("列出当前 PDF 的高亮文字和我的批注，按页码排序，保留标注编号。","List my highlights and comments in the open PDF in page order. Include annotation IDs.")],
    [t("整理文库","Library cleanup"), t("先比对，再改名","Review filenames before renaming"),
      t("选中文献，在浮窗运行「条目整理」。有 DOI 或 PMID 时可向 Crossref 或 PubMed 核对题名。逐行检查改动，只执行勾选项。","Run Organize in the floating panel. A DOI or PMID lets DeepRead check the title with Crossref or PubMed. Compare the old and new names and approve individual changes."),
      t("整理选中的附件，区分正文和补充材料，列出原文件名和建议名称供我核对。","Review the selected attachments. Distinguish main articles from supplements and show old and proposed filenames."), "organize"],
    [t("合并重复项","Duplicates"), t("先看两条记录各自保留了什么","Compare records before merging"),
      t("在浮窗比较疑似重复的文献，指定主条目。确认合并后，另一条记录的标签和子笔记随之移入主条目，重复项进入回收站。","Compare possible duplicates in the floating panel and choose the primary item. Once you approve the merge, the primary item inherits tags and child notes and the duplicate moves to the trash."),
      t("比较选中的两条记录，列出 DOI、题名、作者、年份和子笔记的差异。先不要合并。","Compare the DOI, title, authors, year and child notes of the two selected items. Do not merge them yet.")],
    [t("写作引用","Writing"), t("按期刊格式生成书目","Format the references you selected"),
      t("选中文献，在浮窗按已安装的 CSL 样式生成引文和书目。需要换工具时，还可以导出 RIS 或 BibTeX。","Select items and use an installed CSL style for citations and a bibliography in the floating panel. Export RIS or BibTeX for another tool."),
      t("先列出本机已安装的引文样式，等我选好后，再为选中的文献生成文中引文和参考文献表。","List the installed citation styles first. After I pick one, generate in-text citations and a bibliography for the selected items.")]
  ];
  const faq = [
    [t("哪些内容会发给模型？","What goes to the model?"),t("问题、相关上下文和勾选的附件会发给所选服务商。对话和预设保存在本机。外接工具会收到调用参数。发送未发表资料前，请核实授权。","Your provider receives your question, relevant context and selected files. Chats and presets are stored locally. External tools receive call arguments. Check permissions before sending unpublished work.")],
    [t("换电脑还能接着问吗？","Can I continue on another computer?"),t("两台电脑都安装 v0.12.33 或更新版本。在第一台开启自动同步阅读子笔记，等 Zotero 同步后，在另一台打开相同条目。手动保存的笔记和浮窗对话不会自动导入。","Use v0.12.33 or later on both computers. Enable automatic reading notes on the first, let Zotero sync the child note, then open the same item on the second. Manual notes and floating chats are excluded.")],
    [t("怎样把笔记和 PDF 一起带走？","Can I copy a note with its PDF?"),t("在 Windows 上同时选中本地 PDF 和笔记，右键选「DeepRead → 复制文件」。笔记会转成临时 Markdown 文件。其他系统支持单文件复制。","On Windows, select the local PDF and the note together. Right-click and choose DeepRead → Copy Files. The note becomes a temporary Markdown file. Other platforms support one file at a time.")],
    [t("需要什么版本和服务？","What do I need?"),t("插件声明最低支持 Zotero 7.0。示例在 Windows 的 Zotero 10.0.8 中录制。文件支持、上下文长度与费用取决于你的模型服务。","The manifest requires Zotero 7.0 or later. The demo uses Zotero 10.0.8 on Windows. File support, context limits and costs depend on the model provider.")]
  ];
  const share = t("分享","Share"), watch = t("观看演示","Watch demo");
  const get = t("下载 DeepRead","Get DeepRead"), install = t("安装指南","Installation");
  const copyPrompt = t("复制提问","Copy prompt");
  const blurb = t("在 Zotero 阅读侧栏用 AI 逐篇追问、核对原文并保存笔记。用浮窗整理文献、核对附件改名，或通过 MCP 连接其他助手。","Ask AI about a PDF in Zotero, keep each conversation with its paper and save verified answers as notes. Review library changes and connect tools through MCP.");
  for (const isArticle of [false,true]) {
    const path = isArticle ? lang + "/article.html" : t("zh-CN/","");
    const home = zh || !isArticle ? "index.html" : "../index.html";
    const alt = isArticle ? "../"+t("en","zh-CN")+"/article.html" : t("../index.html","zh-CN/index.html");
    const base = zh || isArticle ? "../" : "", files = zh || isArticle ? "" : "en/";
    const title = isArticle ? article.split(/\r?\n/)[0].slice(2) : t("DeepRead · Zotero AI 论文阅读与文献整理插件","DeepRead · AI reading and library tools for Zotero");
    const desc = isArticle ? article.split(/\r?\n/)[2] : blurb;
    const cta = `<a class="primary" href="${download}">${icon("down")}${get}</a>`;
    const head = `<!doctype html>
<html lang="${lang}"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${site+path}">
<link rel="alternate" hreflang="en" href="${site+(isArticle?"en/article.html":"")}">
<link rel="alternate" hreflang="zh-CN" href="${site+"zh-CN/"+(isArticle?"article.html":"")}">
<link rel="icon" href="${base}logo.svg">
<link rel="stylesheet" href="${base}style.css">
${["og:title","og:description","og:image","og:url","og:type","twitter:card","twitter:title","twitter:description","twitter:image"].map((m,i)=>`<meta ${i<5?"property":"name"}="${m}" content="${esc([title,desc,site+lang+"/social.png",site+path,isArticle?"article":"website","summary_large_image",title,desc,site+lang+"/social.png"][i])}">`).join("\n")}
<script src="${base}app.js" defer></script></head>
<body>
<header class="wrap">
  <a class="logo" href="${home}"><img src="${base}logo.svg" width="36" height="36" alt="">DeepRead</a>
  <nav>${[["guide",t("阅读案例","Reading")],["tasks",t("文库工具","Workflows")],["mcp","MCP"],["video",t("演示","Demo")],["install",install]].map(([id,text])=>`<a href="${isArticle?home:""}#${id}">${text}</a>`).join("")}</nav>
  <div class="tools"><a href="${repo}" class="repo">GitHub ↗</a><a hreflang="${t("en","zh-CN")}" href="${alt}">${icon("globe")}${t("EN","中文")}</a>
  <button type="button" class="share" aria-label="${share}" title="${share}">${icon("share")}</button></div>
</header>`;
    const tail = `<footer class="wrap"><span>DeepRead for Zotero · MIT</span><a href="${guide}">${t("使用文档","Documentation")}</a><a href="${repo}/issues">${t("反馈问题","Report an issue")} ↗</a></footer>
<dialog aria-labelledby="share-title"><button type="button" class="close" aria-label="${t("关闭","Close")}">×</button><h2 id="share-title">${t("分享 DeepRead","Share DeepRead")}</h2>
<input readonly aria-label="URL"><button class="primary" id="copy" aria-live="polite"></button>
<div><a id="shareX" target="_blank" rel="noopener noreferrer">X / Twitter ↗</a><a id="shareLinked" target="_blank" rel="noopener noreferrer">LinkedIn ↗</a></div></dialog>
</body></html>`;
    const articleHTML = marked.parse(article).replace(/<img src="([^"]+)"/g, (match,src) => match + (src==="reader.png"?' width="2000" height="1200"':' width="828" height="1140"') + ' loading="lazy"');
    const out = isArticle ? `<main><article><a href="${home}">← DeepRead</a>${articleHTML}<a class="primary" href="${home}#video">${watch} ${icon("arrow")}</a></article></main>` : `<main>
<section class="hero">
  <a class="edition" href="${repo}/releases/tag/${release}">${t("Zotero 插件","Zotero plugin")} <b>${release}</b> ↗</a>
  <h1>${t("AI 陪你<em>精读","Read research papers <em>with AI")}${underline}</em>${t("科研论文","")}</h1>
  <p>${t("在 Zotero 里对照 PDF 追问研究方法，<br>读懂图表里的数字，核实后存为笔记。","Ask about the methods and make sense of tables beside your PDF in Zotero. <br>Check the answers against the paper and save them as a note.")}</p>
  <div class="actions">${cta}<a class="secondary" href="#video">${icon("play")}${watch}</a></div>
  <small>${t("自备 Gemini、OpenAI 或 DeepSeek 密钥","Bring a Gemini, OpenAI or DeepSeek API key")}</small>
  <figure class="showcase">
    <span class="margin left" aria-hidden="true">${t("对照原文","Check the PDF")}${marginArrow}</span>
    <a class="preview" href="${files}reader.png" title="${t("查看原图","Full screenshot")}"><img src="${files}reader.png" width="2000" height="1200" fetchpriority="high" alt="${t("Zotero 中的流感研究 PDF，右侧 DeepRead 对话解释随机化单位","A trial PDF in Zotero alongside the DeepRead answer about randomization")}"><span>${icon("zoom")}</span></a>
    <span class="margin right" aria-hidden="true">${t("在这里追问","Ask here")}${marginArrow}</span>
    <figcaption><span>${t("每篇文献单独保存对话，切回来就能接着问。","Each paper keeps its own conversation. Come back and pick up where you left off.")}</span><a href="${files}answer.png">${t("放大阅读侧栏","View the reading panel")} ↗</a></figcaption>
  </figure>
</section>
<div class="wrap">
<section id="guide" class="split reading">
  <div id="study">
    <div class="label">${t("精读示例","Reading example")} · PLOS ONE / 2012</div>
    <h2>${t("这项试验，<br>随机分组的是谁？","Who was randomized in this trial?")}</h2>
    <div class="steps">${steps.map(([src,label,detail],i)=>`<button aria-pressed="${!i}" data-src="${files+src}.png" aria-controls="shot"><span>0${i+1}</span><strong>${label}</strong><small>${detail}</small></button>`).join("")}</div>
    <a class="text-link" href="${files}article.html">${t("读完整案例","Read the full case study")} ${icon("arrow")}</a>
  </div>
  <figure class="sheet"><a href="${files}question.png"><img id="shot" width="828" height="1140" src="${files}question.png" alt="${steps[0][1]}"></a><figcaption id="caption" aria-live="polite">${steps[0][1]}</figcaption></figure>
</section>
<section class="continuity">
  <div class="label">${t("阅读笔记","Reading notes")}</div>
  <h2>${t("下次打开，从上次的问题继续","Pick up where you left off")}</h2>
  <div class="columns">${[
    [t("换篇读","Switch papers"),t("同时读几篇，侧栏会显示还有几篇在后台处理。回到原文献，能看到等待时间或回复。","The reading panel counts replies in progress. Return to a paper to see the elapsed time or the answer.")],
    [t("换台电脑","Switch computers"),t("开启自动阅读笔记。等 Zotero 同步子笔记后，另一台电脑上的 DeepRead 可以恢复对话，接着追问。","Enable automatic reading notes. Once Zotero syncs the child note, DeepRead can restore the conversation on another computer.")],
    [t("带去写作","Take notes into writing"),t("一键应用或移除笔记样式。在 Windows 上选中 PDF 和笔记，右键就能一起复制，笔记会转为 Markdown。","Apply or remove note styling in one click. On Windows, copy a PDF and a selected note together. The note becomes a Markdown file.")]
  ].map(([a,b])=>`<div><h3>${a}</h3><p>${b}</p></div>`).join("")}</div>
</section>
<section id="tasks">
  <div class="label">${t("试试这些提问","Prompts to try")}</div>
  <h2>${t("今天要用这批文献做什么？","What are you working on?")}</h2>
  <div class="workflows">${workflows.map(([label,head,body,prompt,src],i)=>`<details name="workflow"${i===0?" open":""}><summary>${label}</summary><div><div><h3>${head}</h3><p>${body}</p>${src?`<a class="text-link" href="${files+src}.png">${t("查看界面","View screenshot")} ↗</a>`:""}</div><blockquote><p>${prompt}</p><button class="copy-prompt">${icon("copy")}<span aria-live="polite">${copyPrompt}</span></button></blockquote></div></details>`).join("")}</div>
</section>
<section id="mcp" class="split">
  <div><div class="label">MCP · Model Context Protocol</div>
  <h2>${t("把 Zotero 接到常用的 AI 助手","Connect Zotero to your AI assistant")}</h2>
  <p>${t("浮窗默认提供 30 个内置工具，无需开启 MCP。想接入其他服务或助手，可以按需开启以下任一方向。","The floating panel includes 30 tools that work without MCP. Enable either direction independently to connect another service or assistant.")}</p>
  <h3>${t("在浮窗调用外部工具","Call external tools from DeepRead")}</h3>
  <p>${t("填入服务方提供的地址并启用外部工具。在浮窗输入 /tools，查看可用工具和来源。","Add the service URL and enable external tools. Type /tools in floating chat to check the available tools and their sources.")}</p>
  <h3>${t("让其他助手调用 DeepRead","Use DeepRead from another assistant")}</h3>
  <p>${t("通过 Zotero MCP 插件共享已启用的工具。例如，让本机助手检索文献、读取标注或提出标签修改。写入方案由你在 Zotero 里逐项确认，助手能查询执行回执。","Share enabled tools through the Zotero MCP plugin. A local assistant can search papers, read annotations or propose tag changes. You review writes in Zotero and the assistant can check the receipt.")}</p>
  <a class="text-link" href="${guide}#mcp">${t("查看双向配置步骤","Set up MCP")} ${icon("arrow")}</a>
  <details><summary>${t("外部助手能直接改写文献吗？","Can an assistant edit records without approval?")}</summary>
  <p>${t("通过 DeepRead 共享的写入工具需要本机确认。一次测试中，助手请求把年份从 2020 改成 2028。点取消后读回 2020，重新提案并勾选执行后才读回 2028。原方案无法重复执行。","DeepRead requires local approval for shared write tools. In a test library, an assistant proposed changing a year from 2020 to 2028. Canceling kept 2020. Approving a new proposal changed it to 2028. The same plan could not be reused.")} <a href="${repo}/blob/master/docs/tool-compatibility.md">${t("实测记录","Test notes")} ↗</a></p></details></div>
  <figure class="sheet"><a href="${files}organize.png"><img src="${files}organize.png" width="828" height="1140" alt="${t("DeepRead 浮窗中附件改名前的逐项核对表","Reviewing a proposed filename in the floating panel")}"></a><figcaption>${t("浮窗审核示例 · 仅预览改名，未执行","Floating panel review · Rename preview only")}</figcaption></figure>
</section>
</div>
<section id="video"><div class="wrap split">
  <div><div class="label">${t("中文讲解与字幕","Narrated and captioned in English")}</div><h2>${t("从一张结果表到一则笔记","From a results table to a note")}</h2>
  <p>${t("跟着 Aiello 等人的流感试验，看看怎样核对第 6 页的表 4，再把结论和出处一起存下来。","Follow an influenza trial by Aiello and colleagues. Check Table 4 on page 6 and save the result with its source.")}</p>
  <a href="${files}narration.txt">${t("阅读讲稿","Transcript")}</a>　<a download href="${files}demo.mp4">${t("下载视频","Download video")} ↓</a></div>
  <video controls playsinline preload="none" width="1920" height="1080" poster="${files}cover.png" src="${files}demo.mp4"><track kind="captions" label="${t("中文","English")}" src="${files}captions.vtt" srclang="${lang}"></video>
</div></section>
<section id="install" class="wrap split">
  <div><div class="label">${install}</div><h2>${t("在 Zotero 里开始","Start in Zotero")}</h2>
  <ol><li>${t("在 GitHub 发布页下载 .xpi 文件。","Download the .xpi file from GitHub Releases.")}</li>
  <li>${t("打开 Zotero「工具 → 插件」，点齿轮，选择从文件安装。","In Zotero’s Tools menu, open Plugins. Choose Install from File in the gear menu.")}</li>
  <li>${t("在「设置 → DeepRead」配置模型和密钥。打开 PDF，核对勾选的附件，在右侧问第一题。","Choose a model and enter your key in DeepRead settings. Open a PDF, check the attachments and ask a question in the reading panel.")}</li></ol>${cta}</div>
  <div><h3>${t("常见问题","Before you start")}</h3>
  ${faq.map(([q,a])=>`<details><summary>${q}</summary><p>${a}</p></details>`).join("")}</div>
</section>
<div class="wrap credit">${t("演示素材","Demo source")} · <a href="${paper}">Aiello et al., PLOS ONE 7(1), e29744 (2012)</a> · CC BY · ${t("截图来自 DeepRead v0.12.31 独立测试库，示例回答依据原文编写。","Captured in an isolated library using DeepRead v0.12.31 and prepared responses.")}</div>
</main>`;
    fs.writeFileSync(isArticle ? dir+"article.html" : (zh ? dir : "site/")+"index.html", [head,out,tail,""].join("\n"));
  }
}
