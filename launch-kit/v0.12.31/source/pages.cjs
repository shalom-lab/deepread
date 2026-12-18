(()=>{const fs=require("node:fs"),marked=require("../../../vendor/marked/marked.umd.js"),repo="https://github.com/shalom-lab/deepread",paper="https://doi.org/10.1371/journal.pone.0029744",download=repo+"/releases/tag/v0.12.31",site=process.env.SITE_URL||"https://shalom-lab.github.io/deepread/";
for(const lang of ["en","zh-CN"]){
 const zh=lang==="zh-CN",t=(a,b)=>zh?a:b;
 const dir="site/"+lang+"/", article=fs.readFileSync(dir+"article.md","utf8");
 const steps=[
 ["question",t("对着 PDF 直接提问","Ask beside the PDF"),t("核对勾选的附件，问 AI 这项试验按什么单位随机分组。","Check the attachment and ask AI what the trial randomized.")],
 ["answer",t("理解研究设计","Understand the study design"),t("对照第 2 页的方法部分，区分参与人数和随机化单位数。","Compare the answer with page two. Distinguish participants from units of assignment.")],
 ["follow",t("追问结果表","Follow up on the results"),t("继续问表 4 的调整后率比，明确比较的是哪两组和哪个结局。","Ask about the adjusted rate ratio in Table 4. Specify the comparison and outcome.")],
 ["result",t("核对结论的边界","Check the interpretation"),t("原文第 6 页，95% 置信区间包含 1。这项比较未达到统计学显著性。","On page six the 95% interval includes one. This comparison was not statistically significant.")],
 ["note",t("保存已核实的回答","Save the checked answers"),t("勾选回答，点击存为笔记。这里展示保存后的子笔记内容。","Select the answers and save a child note under the article. This is the saved content.")]];
 const blurb=t("在 Zotero 里借助 AI 读懂科研论文，理解研究设计、追问结果、核对原文并保存阅读笔记。浮窗用于整理文献。","Use AI to understand research papers in Zotero. Ask about methods and results, verify the source and save notes. Organize references in the floating panel.");
 for(const isArticle of [true,false]){
 const path=isArticle?lang+"/article.html":zh?"zh-CN/":"",home=zh?"index.html":isArticle?"../index.html":"index.html",alt=isArticle?"../"+(zh?"en":"zh-CN")+"/article.html":zh?"../index.html":"zh-CN/index.html";
 const base=(zh||isArticle)?"../":"",files=zh||isArticle?"":"en/";
 const title=isArticle?article.split("\n")[0].slice(2):t("DeepRead · 在 Zotero 里精读医学论文","DeepRead · Read research papers in Zotero");
 const data=t("论文来自 Aiello 等，PLOS ONE 7(1)，e29744（2012）。原文采用 CC BY 许可。使用独立测试库和预先编写的示例回答。","Article by Aiello et al., PLOS ONE 7(1), e29744 (2012), CC BY. Captured in an isolated library with a prepared sample response.");
 const start=t("开始使用","Get started"),share=t("分享","Share"),watch=t("观看演示","Watch demo");
 const shell=`<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title><meta name="description" content="${blurb}"><link rel="canonical" href="${site+path}"><link rel="icon" href="${base}logo.svg"><link rel="stylesheet" href="${base}style.css">
 ${['og:title','og:description','og:image','og:url','og:type','twitter:card','twitter:title','twitter:description','twitter:image'].map((m,i)=>`<meta ${i<5?'property':'name'}="${m}" content="${[title,blurb,site+lang+'/social.png',site+path,isArticle?'article':'website','summary_large_image',title,blurb,site+lang+'/social.png'][i]}">`).join('\n')}
 <script defer src="${base}app.js"></script></head><body>
 <header class="wrap"><a class="logo" href="${home}"><img src="${base}logo.svg" alt="">DeepRead<small>for Zotero</small></a>
 <nav><a href="${home}#study">${t("研究案例","Case study")}</a><a href="${home}#guide">${t("使用方法","Workflow")}</a><a href="${home}#video">${watch}</a><a href="${home}#install">${start}</a></nav>
 <div class="tools"><a class="repo" href="${repo}">GitHub ↗</a><a hreflang="${zh?'en':'zh-CN'}" href="${alt}">${t("English","中文")}</a><button type="button" class="share" aria-label="${share}" title="${share}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M12 15V3m-5 5 5-5 5 5M5 12H3v9h18v-9h-2"/></svg><span>${share}</span></button></div></header>`;
 const tail=`<footer class="wrap"><span class="credit">${data} <a href="${paper}">DOI ↗</a></span><a href="${repo}/issues">${t("反馈问题","Report an issue")} ↗</a></footer>
 <dialog aria-label="${share}"><button type="button" class="close" aria-label="${t("关闭","Close")}">×</button><h3>${t("分享 DeepRead","Share DeepRead")}</h3><a id="shareX" target="_blank" rel="noopener noreferrer">X / Twitter ↗</a><a id="shareLinked" target="_blank" rel="noopener noreferrer">LinkedIn ↗</a><button id="copy"></button><input readonly aria-label="URL"></dialog></body></html>`;
 const out=isArticle?`<article><a href="${home}">← DeepRead</a><br><br>${marked.parse(article)}<a class="primary" href="${home}#video">${watch} →</a></article>`:
 `<main><div class="wrap">
 <div class="hero"><div><div class="kicker">${t("医学文献精读","Journal club")}　/　v0.12.31</div>
 <h1>${t('在 Zotero 里<br><em>用 AI 读懂论文。</em>','Read papers<br><em>with AI.</em>')}</h1>
 <p class="intro">${t("在 PDF 旁边问研究方法、追问统计结果，核对原文后存成笔记。需要整理文献时，再打开浮窗。","Ask about study design and results beside your PDF in Zotero. Verify the answers, save notes, then organize your references in the floating panel.")}</p>
 <div class="btns"><a class="primary" href="${download}">${t("下载插件","Download XPI")} ↓</a><a href="#video">▷ ${watch}</a></div>
 <div class="small">${t("可配置 Gemini、OpenAI 或 DeepSeek。需自备密钥。","Bring your own Gemini, OpenAI or DeepSeek API key.")}</div></div>
 <figure><div class="mat"><a href="${files}reader.png"><img src="${files}reader.png" width="2000" height="1200" style="height:auto" alt="${t("论文原文及阅读侧栏示例回答","The original trial and a sample response in the reading panel")}"></a></div>
 <figcaption><span>Fig. 01　${t("Zotero 实机界面 · 示例回答","Zotero interface · sample answer")}</span><a href="${paper}">Aiello et al., 2012 ↗</a></figcaption></figure></div>
 <section id="study" class="study"><div><div class="kicker">01　/　PLOS ONE　·　2012</div>
 <h2>${t("这项流感试验按什么单位随机分组？","What did this influenza trial randomize?")}</h2><p>${t("摘要里，三个数字挤在同一句话里。读到第 2 页才明白，研究者按住宿单元分配干预。一个单元可以只是一层楼或一条走廊。","The abstract gives three counts in one sentence. Page two explains that assignment was by residence house, which could be just one floor or corridor.")}</p>
 <a href="${files}article.html">${t("读完整案例","Read the article")} →</a></div>
 <div class="stats">${[['1,178',t("参与者","Participants")],['37',t("住宿单元 · 随机化单位","Residence houses randomized")],['5',t("宿舍楼","Residence halls")]].map(([n,l])=>`<div class="stat"><b>${n}</b>${l}</div>`).join('')}<figcaption><a href="${paper}">Aiello et al. · PLOS ONE 7(1), e29744 · pp. 1–2</a></figcaption></div></section>
 <section id="guide" class="guide"><div><div class="kicker">02　/　${t("阅读流程","Workflow")}</div><h2>${t("从研究设计追问到结果","From methods to results")}</h2><p>${t("点击步骤，查看对应界面。","Choose a step to see it in Zotero.")}</p>
 <div class="steps">${steps.map(([src,head,detail],i)=>`<button data-src="${files}${src}.png" aria-pressed="${!i}" aria-controls="shot"><span>0${i+1}</span><strong>${head}<small>${detail}</small></strong></button>`).join('')}</div></div>
 <figure><div class="mat"><img id="shot" src="${files}question.png" alt="${steps[0][1]}"></div><figcaption id="caption" aria-live="polite">${steps[0][2]}</figcaption></figure></section></div>
 <div class="screen" id="video"><div class="wrap"><div><div class="kicker">03　/　${t("演示视频","Walkthrough")}</div><h2>${t("从论文到笔记","From PDF to note")}</h2><p>${t("用一篇流感试验演示 AI 辅助阅读。理解研究设计，追问第 6 页的表 4，核实后存成笔记。含中文讲解和字幕。","Follow a real paper and a prepared response from the first prompt to a checked note. Narrated and captioned in English.")}</p><a download href="${files}demo.mp4">${t("下载视频","Download video")} ↓</a>　<a href="${files}narration.txt">${t("讲稿","Transcript")}</a></div>
 <video controls playsinline preload="metadata" poster="${files}cover.png" src="${files}demo.mp4"><track kind="captions" label="${zh?"中文":"English"}" src="${files}captions.vtt" srclang="${lang}"></video></div></div>
 <section class="wrap guide"><div><div class="kicker">04　/　${t("浮窗","Floating panel")}</div><h2>${t("读完，再整理文献","After reading, organize your library")}</h2><p>${t("在文献库选中条目，打开浮窗，让 DeepRead 列出附件改名建议。核对新旧名称，只执行勾选的改动。","Select records in your library. Ask DeepRead to propose filenames in the floating panel. Review each change and apply only the ones you select.")}</p><a href="${files}organize.png">${t("查看浮窗全图","View the floating panel")} ↗</a></div><figure><div class="mat"><img src="${files}organize.png" alt="${t("浮窗中的文件改名核对表","File rename preview")}"></div><figcaption>${t("演示方案，未执行改名。","Sample proposal. No changes were applied.")}</figcaption></figure></section>
 <section id="install" class="wrap install"><div><div class="kicker">05　/　${start}</div><h2>${t("安装 DeepRead","Install DeepRead")}</h2>
 <ol><li>${t("从发布页下载 .xpi 文件。","Download the .xpi file from the release.")}</li><li>${t("打开 Zotero 插件管理器，点击齿轮，选择从文件安装。","Use the gear menu in Zotero’s plugin manager to install from file.")}</li><li>${t("在 DeepRead 设置里配置服务商和密钥，打开一篇 PDF。","Configure your provider and key in DeepRead settings, then open a PDF.")}</li></ol><a class="primary" href="${download}">DeepRead v0.12.31 ↗</a></div>
 <div><h3>${t("常见问题","Before you start")}</h3>${[[t("附件会发给谁？","Where do my files go?"),t("请求会发往你配置的服务。只选择允许发送的材料，尤其要留意未发表数据。","Requests go to your configured provider. Only attach material you have permission to send, especially unpublished data.")],[t("阅读需要开启 MCP 吗？","Do I need MCP?"),t("单篇阅读无需开启 MCP。浮窗调用外部工具与向其他应用共享工具可单独设置。","Single-paper reading works without MCP. Using external tools and sharing tools with other apps have separate settings.")],[t("能核实哪些兼容性？","Which setup was tested?"),t("画面采自 Windows 上的 Zotero 10.0.8。插件声明的最低版本是 7.0。文件支持和费用取决于所选模型服务。","Captured in Zotero 10.0.8 on Windows. The manifest declares a 7.0 minimum. File handling and charges vary by provider and model.")]].map(([a,b])=>`<details><summary>${a}</summary><p>${b}</p></details>`).join('')}</div></section></main>`;
 fs.writeFileSync(isArticle?dir+'article.html':(zh?dir:"site/")+'index.html',shell+out+tail);
 }
}
})();
