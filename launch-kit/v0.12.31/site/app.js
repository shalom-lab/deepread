const q=s=>document.querySelector(s), zh=document.documentElement.lang==='zh-CN';
const popup=q('dialog'), github='https://github.com/shalom-lab/deepread';
q('.share').onclick=()=>{
 const link=location.protocol==='file:'||['localhost','127.0.0.1'].includes(location.hostname)?github:location.href.split('#')[0];
 const url=encodeURIComponent(link);
 q('dialog input').value=link;
 q('#shareX').href='https://twitter.com/intent/tweet?url='+url+'&text='+encodeURIComponent(document.title);
 q('#shareLinked').href='https://www.linkedin.com/sharing/share-offsite/?url='+url;
 q('#copy').textContent=zh?'复制链接':'Copy link';
 popup.showModal();
};
q('.close').onclick=()=>popup.close();
q('#copy').onclick=async()=>{
 const input=q('dialog input');
 try{await navigator.clipboard.writeText(input.value);q('#copy').textContent=zh?'已复制':'Copied'}
 catch{input.select();q('#copy').textContent=zh?'链接已选中，请手动复制':'Link selected. Copy it now.'}
};
const buttons=[...document.querySelectorAll('.steps button')];
for(const btn of buttons)btn.onclick=()=>{
 buttons.forEach(el=>el.setAttribute('aria-pressed',el===btn?'true':'false'));
 q('#shot').src=btn.dataset.src;q('#shot').alt=btn.innerText;q('#caption').textContent=btn.innerText.split('\n').slice(-1)[0];
};
