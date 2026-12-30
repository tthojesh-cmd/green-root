(()=>{
 const synth=window.speechSynthesis;
 let serial=0,current;
 const norm=s=>s.toLowerCase().replaceAll('_','-');
 function voices(lang){
   const code=norm(lang),base=code.split('-')[0];
   const score=v=>(norm(v.lang)===code?5:0)+(/natural|neural|enhanced|premium/i.test(v.name)?3:0)+(v.default?1:0);
   return (synth?.getVoices()||[]).filter(v=>norm(v.lang).split('-')[0]===base).sort((a,b)=>score(b)-score(a));
 }
 function stop(){serial++;current=null;synth?.cancel()}
 async function play(text,lang,status){
   stop();
   const id=serial;
   if(!synth||!window.SpeechSynthesisUtterance){status.textContent='Voice playback is unavailable in this browser.';return}
   if(!synth.getVoices().length)await new Promise(resolve=>setTimeout(resolve,450));
   if(id!==serial)return;
   const list=voices(lang);
   let selected,speed;
   try{selected=localStorage.greenrootSpeaker;speed=localStorage.greenrootSpeed}catch{}
   const first=list.find(v=>v.voiceURI===selected)||list[0];
   const pieces=[];
   for(let part of text.replace(/https?:\/\/\S+|\p{Extended_Pictographic}|\uFE0F/gu,' ').split(/\n+|(?<=[.!?।])\s+/u)){
     part=part.trim();
     while(part.length>145){
       const cut=part.lastIndexOf(' ',145);
       if(cut<1)break;
       pieces.push(part.slice(0,cut));part=part.slice(cut+1);
     }
     if(part)pieces.push(part);
   }
   function next(i,retry=false){
     if(id!==serial)return;
     if(i>=pieces.length){current=null;status.textContent='';return}
     const u=current=new SpeechSynthesisUtterance(pieces[i]);
     const voice=retry?list.find(v=>v!==first):first;
     u.lang=voice?.lang||lang;
     if(voice)u.voice=voice;
     u.rate=({slow:.78,fast:1.08})[speed]||.92;
     u.onstart=()=>{if(current===u)status.textContent='Speaking…'};
     u.onend=()=>{if(current===u)setTimeout(()=>next(i+1),135)};
     u.onerror=()=>{
       if(current!==u)return;
       if(!retry&&first)return next(i,true);
       status.textContent='Voice unavailable. Check the '+lang+' speech voices on your device.';
     };
     try{synth.speak(u)}catch{u.onerror()}
   }
   next(0)
 }
 window.greenVoice={play,stop,voices};
})();
