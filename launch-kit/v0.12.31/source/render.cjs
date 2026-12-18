const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const story=require('./story.json');
const {execFileSync}=require('node:child_process');
const root=path.resolve('site');
fs.copyFileSync('../../images/logo.svg','site/logo.svg');
const defaults=`
*{box-sizing:border-box}body{margin:0;color:#201b38;font-family:"Segoe UI","Microsoft YaHei",sans-serif}main{overflow:hidden;position:relative;width:1920px;height:1080px;transform-origin:top left;background:#f8f6f0}
.brand{position:absolute;top:82px;left:106px;display:flex;align-items:center;font-size:45px;font-weight:720;letter-spacing:-1.6px;gap:17px}
.brand img{width:63px}.brand span{font-size:30px;font-weight:500;letter-spacing:0;border-left:1px solid #bbb3cb;margin-left:12px;padding-left:28px}
.halo{position:absolute;width:990px;height:1200px;top:0;left:930px;background:linear-gradient(90deg,#2838690d 1px,transparent 1px),linear-gradient(#2838690d 1px,transparent 1px),#e6e9f2;background-size:48px 48px}
h1{font:600 88px/1.18 Georgia,"Noto Serif SC",serif;letter-spacing:-3px;margin:26px 0 45px;text-wrap:balance}
.copy{position:absolute;left:110px;width:810px;top:488px;transform:translateY(-50%)}
.eyebrow{font-size:28px;letter-spacing:4px;color:#5835d4;font-weight:650;text-transform:uppercase}
.line{width:106px;height:9px;background:#ff7849;margin:32px 0}
.lede{font-size:35px;line-height:1.55;max-width:760px;text-wrap:balance}
.fine{position:absolute;top:846px;left:110px;font:26px/1.4 "Segoe UI","Microsoft YaHei";color:#575268}
.shot{width:785px;position:absolute;left:1015px;top:493px;transform:translateY(-50%);overflow:hidden;background:white;border-radius:22px;border:2px solid #201b3822;box-shadow:0 40px 85px #2b196329}
.shot img{position:absolute;left:0;width:100%}.focus{position:absolute;outline:6px solid #653bdc;border-radius:12px;box-shadow:0 0 0 5px #fff9}
.numbers strong{font:500 62px Georgia}.numbers p{font-size:34px;margin:10px 0 9px}
.progress{position:absolute;left:0;bottom:0;background:#ff9657;height:9px}.rail{background:#22183c;position:absolute;top:923px;bottom:0;left:0;right:0}
`;
async function run(){
 const browser=await require('./browser.cjs')();
 const page=await browser.newPage({viewport:{width:1920,height:1080}});
 fs.mkdirSync('build',{recursive:true});
 fs.writeFileSync('build/stage.html','<!doctype html>');
 await page.goto(pathToFileURL(path.resolve('build/stage.html')).href);
 for(const lang of ['zh-CN','en']){
 const zh=lang==='zh-CN', t=(a,b)=>zh?a:b, d='site/'+lang, f='build/'+lang;
 fs.mkdirSync(f,{recursive:true});
 const txt=t(['在 Zotero 里读懂研究方法，追问统计结果。','Aiello 等，PLOS ONE，2012 年。','“研究按个人还是按住宿单元随机分组？”','1,178 名参与者，37 个随机化单位。见原文第 1–2 页。','“联合干预组与对照组相比，实验室确诊流感的率比怎么解读？”','表 4 · 调整后率比 0.57。95% 置信区间包含 1。','把核对过的回答存到文献下。','图钉把常用提问变成快捷指令。','核对附件改名建议，再决定是否执行。','github.com/shalom-lab/deepread'],['Understand the methods. Ask what the results mean.','Aiello et al. · PLOS ONE · 2012','“Did the trial randomize people or residence houses?”','1,178 participants. 37 randomized units. Verify on pages 1–2.','“How should I interpret the rate ratio for confirmed influenza?”','Table 4 · Adjusted rate ratio 0.57. The 95% interval includes 1.','Keep the answers you verified with the paper.','The pin turns a preset into a shortcut.','Review proposed filenames before applying changes.','github.com/shalom-lab/deepread']);
 const brand='<div class="brand"><img src="logo.svg">DeepRead<span>'+t("适用于 Zotero","for Zotero")+'</span></div>';
 const detail=(i,flip)=>{
 if(i===0 || i===9)return '<div class="shot" style="width:960px;left:914px;height:576px"><img src="'+lang+'/reader.png"></div>';
 const rows=[null,['start',0,248,[15,115,383,100]],
 ['question',385,184,[12,463,387,61]],['answer',237,143],['follow',385,184,[12,463,387,61]],['result',237,143],
 ['note',204,362],[flip?'pin':'pick',flip?350:380,187,[13,(flip?485:521)-16,299,32]],['organize',0,398]];
 const [id,y,h,rect]=rows[i],k=781/414;
 let focus='';
 if(rect){const [x,v,a,b]=rect;focus='<div class="focus" style="left:'+x*k+'px;top:'+(v-y)*k+'px;width:'+a*k+'px;height:'+b*k+'px"></div>'}
 return '<div class="shot" style="height:'+h*k+'px"><img src="'+lang+'/'+id+'.png" style="top:-'+y*k+'px">'+focus+'</div>';
 };
 async function draw(out,html,width=1920,height=1080,scale=1,extra=''){
 await page.setViewportSize({width,height});
 await page.setContent('<!doctype html><meta charset="utf-8"><base href="'+pathToFileURL(root+'/').href+'"><style>'+defaults+extra+'</style><main style="transform:scale('+scale+')">'+html+'</main>');
 await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(im=>im.decode()))});
 const bounds=await page.locator('.copy').boundingBox();
 if(bounds && bounds.y+bounds.height>height*.87)console.log("review text bounds",out,bounds);
 await page.screenshot({path:out});
 }
 const scene=(i,flip=false)=>'<div class="halo"></div>'+brand+'<div class="copy"><div class="eyebrow">'+('0'+(i+1)).slice(-2)+'　/　'+t('医学文献精读','Journal club')+'</div><h1>'+story[i][zh?1:2]+'</h1><div class="line"></div><div class="lede">'+txt[i]+'</div></div>'+detail(i,flip)+'<div class="fine">'+t('Aiello 等（2012） · 实机画面，回答为示例','Aiello et al. (2012)   /   Zotero UI, sample response')+'</div><div class="rail"></div><div class="progress" style="width:'+((i+1)*10)+'%"></div>';
 for(let i=0;i<story.length;i++)await draw(f+'/'+i+'.png',scene(i));
 await draw(f+'/7b.png',scene(7,true));
 const head=t('用 AI 读懂<br>科研论文。','Read papers<br>with AI.');
 const hero='<div class="halo"></div>'+brand+'<div class="copy"><div class="eyebrow">'+t('医学文献精读　/　示例回答','Journal club　/　Sample response')+'</div><h1 style="font-size:'+t(103,100)+'px">'+head+'</h1><div class="line"></div><div class="lede">'+t('在 Zotero 里理解方法、追问结果、保存笔记。','Explore methods, interpret results and save notes in Zotero.')+'</div></div>'+detail(9).replace('left:914px','left:918px')+'<div class="fine">Aiello et al. (2012)　 ·　 PLOS ONE　 ·　 CC BY</div>';
 await draw(d+'/cover.png',hero,1920,1080,1,'.copy{top:548px}.fine{top:961px}.shot{top:535px}');
 await draw(d+'/social.png',hero,1200,630,.625,'.copy{top:520px}.fine{top:898px}.shot{top:503px}');
 await draw(d+'/portrait.png',hero,1080,1350,1,'main{width:1080px;height:1350px}.halo{top:510px;left:0;width:1080px}.brand{top:66px;left:90px}.copy{top:182px;left:90px;width:924px;transform:none}.copy h1{font-size:80px!important;line-height:1.03;margin:22px 0}.copy .lede{font-size:32px;max-width:944px}.line{display:none}.shot{left:60px!important;top:873px}.fine{top:1250px;left:150px}');
 await draw(d+'/feature.png',scene(5),1600,900,1600/1920,'.rail,.progress{display:none}.shot,.copy{top:538px}.fine{top:955px}');
 }
 await browser.close()
}
run().catch(e=>{console.error(e);process.exit(1)})
