const fs=require("node:fs"),{execFileSync,spawnSync}=require("node:child_process"),assert=require("node:assert/strict");
const run=(bin,args)=>execFileSync(bin,args,{encoding:'utf8',windowsHide:true});
const info=file=>JSON.parse(run("ffprobe",["-v","error","-show_streams","-show_format","-of","json",file]));
const results={};
for(const lang of ["zh-CN","en"]){
 const dir="site/"+lang+"/",r=results[lang]={};
 for(const [name,width,height] of [["demo",1920,1080],["preview",1280,720]]){
 const file=dir+name+".mp4",m=info(file),v=m.streams.find(x=>x.codec_type==="video"),a=m.streams.find(x=>x.codec_type==="audio");
 assert(v.width===width&&v.height===height&&v.codec_name==="h264"&&a.codec_name==="aac");
 assert(Math.abs(a.duration-v.duration)<.15);
 const decoded=spawnSync('ffmpeg',['-hide_banner','-nostats','-xerror','-i',file,'-af','ebur128=peak=true:framelog=verbose','-f','null','-'],{encoding:'utf8',windowsHide:true});
 assert.equal(decoded.status,0,decoded.stderr);
 const peak=Number(decoded.stderr.match(/Peak:\s+([-\d.]+) dBFS/)?.[1]);
 const loudness=Number(decoded.stderr.match(/I:\s+([-\d.]+) LUFS/)?.[1]);
 assert(peak<0&&loudness>=-21&&loudness<=-14,file+' '+peak+' dBTP '+loudness+' LUFS');
 r[name]={width,height,video:v.codec_name,audio:a.codec_name,seconds:+v.duration,peak,loudness};
 }
 const time=s=>s.split(":").reduce((n,p)=>60*n+Number(p.replace(",",".")),0);
 let end=0;
 const cues=fs.readFileSync(dir+"captions.srt","utf8").trim().split(/\r?\n\r?\n/);
 const vtt=fs.readFileSync(dir+"captions.vtt","utf8");
 for(const [i,c] of cues.entries()){
 const [id,range,...body]=c.split(/\r?\n/),[s,e]=range.split(' --> ').map(time);
 assert(+id===i+1&&s>=end&&e>s&&body.join('').trim()&&vtt.includes(range.replaceAll(',','.'))&&vtt.includes(body.join('\n')));
 end=e;
 }
 const wav=info(dir+"voice.wav");
 assert(Math.abs(wav.format.duration-r.demo.seconds)<.15&&end<=r.demo.seconds);
 r.captions=cues.length;
 for(const [name,x,y] of [['cover',1920,1080],['social',1200,630],['portrait',1080,1350],['feature',1600,900]]){
 const b=fs.readFileSync(dir+name+'.png');assert(b.readUInt32BE(16)===x&&b.readUInt32BE(20)===y);
 }
 r.png=fs.readdirSync(dir).filter(p=>p.endsWith(".png")).length;
 for(const f of fs.readdirSync(dir).filter(p=>/\.(md|html|txt|vtt|srt)$/.test(p))){
 const body=fs.readFileSync(dir+f,'utf8');
 assert(!/C:\\Users|D:\\Antigravity|reuse it in the next trial|shade on campus|树荫|七度温差|sk-[a-zA-Z0-9]{20,}/i.test(body),f);
 }
}
console.log(results);fs.writeFileSync('build/media.json',JSON.stringify(results,null,2));
