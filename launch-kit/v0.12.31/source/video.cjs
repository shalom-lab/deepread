const fs=require('node:fs'),{execFileSync}=require('node:child_process'),story=require('./story.json');
const run=(bin,args)=>execFileSync(bin,args,{encoding:'utf8',windowsHide:true,stdio:['ignore','pipe','inherit']});
const ff=(...args)=>run('ffmpeg',['-hide_banner','-loglevel','error','-y',...args]);
const normalize=s=>s.toLowerCase().replace(/[^\p{L}\p{N}]/gu,'').replaceAll('deepreed','deepread');
const time=sec=>new Date(Math.round(sec*1000)).toISOString().slice(11,23);
for(const lang of ['en','zh-CN']){
 const zh=lang!=='en', d='site/'+lang, f='build/'+lang, a='source/audio/'+lang;
 const frames=[],cues=[],names=[],fps=24;
 const {segments,voice}=JSON.parse(fs.readFileSync(a+'/timings.json','utf8'));
 console.log(lang,voice);
 let offset=0;
 for(const [i,row] of story.entries()){
  const {line:original,words}=segments[i];
  if(original!==row[zh?3:4] || normalize(words.map(w=>w[0]).join(''))!==normalize(original))
   throw Error('Narration and word timing mismatch '+lang+' '+i);
  const dur=words.at(-1)[2],num=Math.ceil((dur+.49)*fps),len=num/fps;
  ff('-i',a+'/'+i+'.wav','-af','adelay=110:all=1,apad','-t',String(len),f+'/p'+i+'.wav');
  const line=row[zh?3:4], parts=line.match(zh?/[^，。？！]+[，。？！]?/g:/[^.?!]+[.?!]?/g).map(s=>s.trim());
  let phrases=[],current='';
  for(const s of parts){
   if(current && current.length+s.length>(zh?32:78)){phrases.push(current);current=''}
   current+=(current&&!zh?' ':'')+s;
  }
  phrases.push(current);
  let word=0;
  for(const s of phrases){
   const first=word;
   let spoken='';
   while(word<words.length && normalize(spoken).length<normalize(s).length) spoken+=words[word++][0];
   if(normalize(spoken)!==normalize(s))throw Error('Missing word boundary for '+s);
   const start=words[first][1]+.09;
   const end=Math.min(words[word-1][2]+.32,(words[word]?.[1]??len)+.09);
   cues.push([offset+start,offset+end,s]);
  }
  offset+=len;
  frames.push(num);names.push('p'+i+'.wav');
 }
 const save=(path,text)=>fs.writeFileSync(path,text+'\n');
 save(d+'/narration.txt',story.map(r=>r[zh?3:4]).join('\n\n'));
 save(d+'/captions.srt',cues.map(([s,e,t],i)=>[i+1,time(s).replace('.',',')+' --> '+time(e).replace('.',','),t].join('\n')).join('\n\n'));
 save(d+'/captions.vtt','WEBVTT\n\n'+cues.map(([s,e,t])=>time(s)+' --> '+time(e)+'\n'+t).join('\n\n'));
 save(f+'/sound.txt',names.map(n=>'file '+n).join('\n'));
 const mix='loudnorm=I=-17:TP=-2:LRA=9'+(zh?',volume=1.5dB,alimiter=limit=0.63:attack=4:release=35:level=0:latency=1':'');
 ff('-f','concat','-safe','0','-i',f+'/sound.txt','-af',mix,'-ar','48000',d+'/voice.wav');
 const files=[];
 for(const [i,num] of frames.entries()){
 const shots=i===7?[[7,Math.floor(num*.54)],['7b',num-Math.floor(num*.54)]]:[[i,num]];
 for(const [name,n] of shots){
 const part=f+'/v'+name+'.mp4';
 const filters=['format=yuv420p','drawbox=x=0:y=1071:w=1920:h=9:c=0x22183c:t=fill'];
 if(name!=='7b')filters.push('fade=t=in:st=0:d=0.16:color=0x25203a');
 if(name!==7)filters.push('fade=t=out:st='+(n/fps-.16)+':d=0.16:color=0x25203a');
 ff('-loop','1','-framerate',String(fps),'-i',f+'/'+name+'.png','-vf',filters.join(','),'-frames:v',String(n),'-c:v','libx264','-preset','superfast','-threads','4','-crf','15',part);
 files.push('file v'+name+'.mp4');
 }
 }
 save(f+'/video.txt',files.join('\n'));
 ff('-f','concat','-safe','0','-i',f+'/video.txt','-c','copy',f+'/silent.mp4');
 const style='FontName='+(zh?'Microsoft YaHei':'Arial')+',FontSize=12,PrimaryColour=&H00FFFFFF,BorderStyle=1,Outline=0,Shadow=0,Alignment=2,MarginV=12,MarginL=12,MarginR=12';
 const vf="subtitles="+d+"/captions.srt:force_style='"+style+"',drawbox=x=0:y=1072:w=1920:h=8:color=0x5744e6:t=fill[base];color=c=0xF5A26D:s=1920x8:r=24:d="+offset+"[marker];[base][marker]overlay=x='-1920+1920*t/"+offset+"':y=1072:shortest=1";
 ff('-i',f+'/silent.mp4','-i',d+'/voice.wav','-filter_complex',vf,'-c:v','libx264','-crf','17','-preset','superfast','-threads','5','-c:a','aac','-b:a','144k','-movflags','+faststart',d+'/demo.mp4');
 const start=String((frames[0]+frames[1])/fps);
 ff('-ss',start,'-i',d+'/demo.mp4','-ss',start,'-i',d+'/voice.wav','-map','0:v','-map','1:a','-t',String((frames[2]+frames[3])/fps),'-vf','scale=1280:720','-c:v','libx264','-crf','19','-preset','superfast','-c:a','aac','-b:a','144k','-movflags','+faststart',d+'/preview.mp4');
 save(f+'/timing.json',JSON.stringify({frames,offset,cues},null,2));
 console.log(lang,offset,cues.length);
}
