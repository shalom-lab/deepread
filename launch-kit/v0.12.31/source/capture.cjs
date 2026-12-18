// Run from the version directory. Uses only a temporary Zotero profile.
const {runSmoke}=require('../../../tests/host-smoke.cjs');
const fs=require('node:fs'),path=require('node:path');
async function exercise(dir){
 const report={host:Zotero.version}, dr=Zotero.DeepRead, profile=PathUtils.join(dir,'profile');
 try {
 await Zotero.uiReadyPromise;
 if(Services.dirsvc.get("ProfD",Ci.nsIFile).path!==profile || !Zotero.DataDirectory.dir.startsWith(profile+"\\"))throw Error('wrong profile');
 await dr.Store.open();
 dr.rootURI=Services.io.newFileURI(Zotero.File.pathToFile(dir)).spec.replace(/\/?$/,"/");
 const w=Zotero.getMainWindow(),d=w.document;
 const root=await IOUtils.readUTF8(PathUtils.join(dir,"output.txt"));
 const pause=ms=>Zotero.Promise.delay(ms);
 dr.log=msg=>{if(/failed/i.test(msg))report.log=msg};
 dr.showAlert=(_,msg)=>{report.notice=msg};
 dr.syncProviderConfig=async()=>{};
 dr._refreshConfigStatus=()=>{};
 const paper=new Zotero.Item("journalArticle");
 paper.setField("title","Facemasks, Hand Hygiene, and Influenza among Young Adults: A Randomized Intervention Trial");
 paper.setField("publicationTitle","PLoS ONE");
 paper.setField("volume","7");paper.setField("issue","1");paper.setField("date","2012-01-25");paper.setField("pages","e29744");
 paper.setField("DOI","10.1371/journal.pone.0029744");
 paper.setCreators([["Allison E.","Aiello"],["Vanessa","Perez"],["Rebecca M.","Coulborn"],["Brian M.","Davis"],["Monica","Uddin"],["Arnold S.","Monto"]].map(([firstName,lastName])=>({firstName,lastName,creatorType:"author"})));
 await paper.saveTx();
 const att=await Zotero.Attachments.importFromFile({file:PathUtils.join(dir,"Aiello-2012.pdf"),parentItemID:paper.id});
 att.setField("title","Aiello et al. · PLOS ONE · 2012 · e29744");await att.saveTx();
 const reader=await Zotero.Reader.open(att.id);await pause(2900);
 const frame=reader._iframe || reader._iframeWindow?.frameElement;
 if(frame?.style){frame.style.setProperty("max-width","575px","important");frame.style.setProperty("width","575px","important");}
 await pause(900);
 report.frame=frame?.getBoundingClientRect?.().width;
 report.dims=[w.innerWidth,w.innerHeight];
 for(const lang of [await IOUtils.readUTF8(PathUtils.join(dir,"lang.txt"))]){
 dr.chatHistory.clear();
 const zh=lang!=="en";
 dr._locale=zh?"zh":"en";
 const t=(a,b)=>zh?a:b;
 const query=t("本研究的随机化单位是什么？请区分参与人数和随机分组的单位数，标明原文页码。","What was the unit of randomization? Distinguish the participant count from the number of units randomized. Cite the pages.");
 const reply=t("示例回答 · 第 1–2 页\n\n1,178 名参与者住在 5 栋宿舍楼内。随机分组的是 37 个住宿单元（residence houses）。","Sample answer · pp. 1–2\n\nThe trial enrolled 1,178 residents in five halls. The 37 residence houses were the units randomized.");
 const follow=t("表 4 中，口罩联合手卫生组与对照组相比，实验室确诊流感的调整后率比怎么解读？","In Table 4, how should I interpret the adjusted rate ratio for confirmed influenza, masks plus hand hygiene versus control?");
 const result=t("示例回答 · 第 6 页，表 4\n\n调整后率比为 0.57（95% CI 0.26–1.24）。区间包含 1，这一比较未达到统计学显著性。","Sample answer · p. 6, Table 4\n\nAdjusted rate ratio 0.57 (95% CI 0.26–1.24). The interval includes 1. This comparison was not statistically significant.");
 dr.provider={config:{_providerName:"gemini",model:"gemini-2.5-flash",apiKey:"fixture"},chat:async (h,c,data)=>{if(data.files.length!==1 || ![query,follow].includes(h.at(-1).content)) throw Error("wrong prompt or file");return {content:h.at(-1).content===query?reply:result}}};
 const names=t(["精读摘要","随机化单位","提取结局","偏倚风险"],["Read abstract","Randomization","Outcomes","Risk of bias"]);
 await dr.savePromptPresets(names.map((name,i)=>({name,prompt:i===1?query:name})));
 const box=d.createElement("div");
 box.style.cssText="display:flex;flex-direction:column;position:fixed;top:3px;left:581px;width:414px;height:570px;z-index:999999;background:white;overflow:hidden;color:#252532;";
 d.documentElement.appendChild(box);
 const pane=d.createElement("div");pane.style.cssText="width:100%;height:100%;min-height:0;";
 box.append(pane);
 await dr.renderItemPane(pane,paper);
 const find=q=>pane.querySelector(q);
 dr._fillModelPicker(find(".deepread-chat-model-select-cls"),"gemini","gemini-2.5-flash");
 const shot=async(name,el)=>{
 await pause(125);
 const b=name==="reader"?{x:0,y:0,width:w.innerWidth,height:w.innerHeight}:box.getBoundingClientRect();
 const canvas=d.createElementNS("http://www.w3.org/1999/xhtml","canvas");
 canvas.width=b.width*2;canvas.height=b.height*2;
 const ctx=canvas.getContext("2d");ctx.scale(2,2);
 ctx.drawWindow(w,b.x,b.y,b.width,b.height,"#fff");
 await IOUtils.write(PathUtils.join(root,lang,name+".png"),new Uint8Array(await (await w.fetch(canvas.toDataURL())).arrayBuffer()));
 if(el){const a=el.getBoundingClientRect();report[lang+name]=[a.x-b.x+a.width/2,a.y-b.y+a.height/2].map(Math.round)}
 };
 const picker=find('#deepread-preset-select');
 await shot("start",picker);
 const editor=find(".deepread-preset-editor");
 const header=editor.parentNode.previousElementSibling;
 const controls=header.querySelectorAll("button");
 controls[1].click();
 const list=editor.querySelector("select");list.selectedIndex=1;list.dispatchEvent(new w.Event('change'));
 await shot("edit",editor.querySelector("textarea"));
 controls[0].click();
 [...pane.querySelectorAll("button")].find(b=>b.textContent==="▼")?.click();
 picker.firstElementChild.click();
 const pin=picker.querySelectorAll("[data-preset-pin]")[1];
 await shot("pick",pin);
 pin.click();await dr._presetPinWrite;await pause(80);
 await shot("pin",picker.querySelectorAll("[data-preset-pin]")[1]);
 picker.firstElementChild.click();
 const tag=find("[data-pinned-send]");
 await shot("tag",tag);
 const ask=find('#deepread-chat-input');
 const send=text=>{ask.value=text;ask.dispatchEvent(new w.KeyboardEvent("keydown",{key:"Enter",bubbles:true}))};
 ask.value=query;
 await shot("question",ask);
 send(query);
 for(let i=0;i<100 && find("#deepread-run-btn").disabled;i++)await pause(40);
 const button=pane.querySelectorAll(".deepread-msg-action-note")[1];
 if(!button)throw Error("reply missing");
 await shot("answer",button);
 await shot("reader");
 ask.value=follow;
 await shot("follow",ask);
 send(follow);
 for(let i=0;i<100 && find("#deepread-run-btn").disabled;i++)await pause(40);
 if(!find('#deepread-chat-container').textContent.includes("0.57"))throw Error("follow-up missing");
 await shot("result",pane.querySelectorAll(".deepread-msg-action-note")[3]);
 const prior=new Set(paper.getNotes());
 await dr.handleSaveAsNote(paper,find('#deepread-chat-container'),[1,3]);
 for(let i=0;i<100&&paper.getNotes().length===prior.size;i++)await pause(40);
 const note=Zotero.Items.get(paper.getNotes().find(id=>!prior.has(id)));
 report.note=note?.getNote().replace(/<[^>]*>/g,"").slice(0,540);
 if(!note || !note.getNote().includes("37"))throw Error("missing localized note");
 const page=d.createElementNS("http://www.w3.org/1999/xhtml","iframe");
 page.style.cssText="border:0;width:100%;height:100%;background:white";
 box.replaceChildren(page);
 await pause(100);
 const doc=page.contentDocument;
 doc.open();doc.write('<!doctype html><meta charset="utf-8"><style>body{margin:20px;font:15px/1.6 system-ui;color:#222}h1,h2{font-size:19px}pre{white-space:pre-wrap}</style>'+note.getNote());doc.close();
 await shot('note');
 const side=dr.SidebarChat;
 side._frame=page;
 await side._mountAsync(page,side._gen);
 side._messages=[{role:"user",content:t("整理这篇论文的附件，先让我核对改名方案。","Organize the attachment for this paper. Show me the proposed filename first.")}];
 side._renderMessages();
 const plan=side._confirmPlan([{name:t("附件改名","Rename file"),detail:"Aiello-2012.pdf → Aiello_2012_PLOS_ONE_e29744.pdf"}],new Map(),1,[t("示例方案 · 尚未执行","Sample proposal · No changes made")]);
 await shot("organize");
 page.contentDocument.querySelector(".plan .btn-ghost").click();
 await plan;
 box.remove();
 }
 report.ok=true;
 }catch(e){report.error=String(e)+"\n"+e.stack}
 finally{await dr.Store.close()}
 await IOUtils.writeUTF8(PathUtils.join(dir,"result.json"),JSON.stringify(report));
 if(Services.dirsvc.get("ProfD",Ci.nsIFile).path===profile)Services.startup.quit(Ci.nsIAppStartup.eForceQuit);
}
runSmoke({name:"launch",modules:["deepread.js","tools/Store.js","tools/ToolRuntime.js","tools/ToolDiscovery.js","agents/SidebarChat.js"],exercise,prepare(dir){
 for(const l of ["en","zh-CN"])fs.mkdirSync(path.resolve('site',l),{recursive:true});
 fs.writeFileSync(path.join(dir,"output.txt"),path.resolve("site"));
 const language=process.argv[3]==="en"?"en":"zh-CN";
 fs.writeFileSync(path.join(dir,"lang.txt"),language);
 fs.writeFileSync(path.join(dir,'profile','prefs.js'),'user_pref("intl.locale.requested", "'+(language==="en"?"en-US":"zh-CN")+'");\n');
 fs.cpSync(path.resolve("../../vendor/marked"),path.join(dir,"vendor/marked"),{recursive:true});
 fs.cpSync(path.resolve("../../vendor/katex"),path.join(dir,"vendor/katex"),{recursive:true});
 fs.copyFileSync(path.resolve("build/Aiello-2012.pdf"),path.join(dir,"Aiello-2012.pdf"));
}}).catch(e=>{console.error(e.message);process.exitCode=1})
