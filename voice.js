/* STARC suara: bicara dalam banyak bahasa.
   Memilih suara terbaik di perangkat untuk tiap bahasa, mendeteksi bahasa teks
   secara otomatis (per kalimat), dan memberi pilihan bahasa untuk mikrofon. */
(function(){
"use strict";
const en=()=>lang==="en";
const T=(a,b)=>en()?b:a;
const LS=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}};
const syn=window.speechSynthesis;

/* [kode, nama asli, nama Indonesia, nama Inggris, kalimat contoh] */
const LANGS=[
["id-ID","Bahasa Indonesia","Indonesia","Indonesian","Halo, aku STARC, asisten keuanganmu."],
["en-US","English","Inggris","English","Hello, I'm STARC, your finance assistant."],
["ms-MY","Bahasa Melayu","Melayu","Malay","Helo, saya STARC, pembantu kewangan anda."],
["zh-CN","中文（简体）","Mandarin","Chinese (Simplified)","你好，我是 STARC，你的理财助手。"],
["zh-TW","中文（繁體）","Mandarin Taiwan","Chinese (Traditional)","你好，我是 STARC，你的理財助理。"],
["ja-JP","日本語","Jepang","Japanese","こんにちは、私はSTARC、あなたの家計アシスタントです。"],
["ko-KR","한국어","Korea","Korean","안녕하세요, 저는 STARC, 당신의 재무 도우미예요."],
["hi-IN","हिन्दी","Hindi","Hindi","नमस्ते, मैं STARC हूँ, आपका वित्त सहायक।"],
["bn-BD","বাংলা","Bengali","Bengali","হ্যালো, আমি STARC, আপনার আর্থিক সহকারী।"],
["ta-IN","தமிழ்","Tamil","Tamil","வணக்கம், நான் STARC, உங்கள் நிதி உதவியாளர்."],
["ar-SA","العربية","Arab","Arabic","مرحباً، أنا STARC، مساعدك المالي."],
["he-IL","עברית","Ibrani","Hebrew","שלום, אני STARC, העוזר הפיננסי שלך."],
["tr-TR","Türkçe","Turki","Turkish","Merhaba, ben STARC, finans asistanınız."],
["ru-RU","Русский","Rusia","Russian","Привет, я STARC, ваш финансовый помощник."],
["uk-UA","Українська","Ukraina","Ukrainian","Привіт, я STARC, ваш фінансовий помічник."],
["pl-PL","Polski","Polandia","Polish","Cześć, jestem STARC, twój asystent finansowy."],
["de-DE","Deutsch","Jerman","German","Hallo, ich bin STARC, dein Finanzassistent."],
["fr-FR","Français","Prancis","French","Bonjour, je suis STARC, votre assistant financier."],
["es-ES","Español","Spanyol","Spanish","Hola, soy STARC, tu asistente financiero."],
["pt-BR","Português","Portugis","Portuguese","Olá, eu sou o STARC, seu assistente financeiro."],
["it-IT","Italiano","Italia","Italian","Ciao, sono STARC, il tuo assistente finanziario."],
["nl-NL","Nederlands","Belanda","Dutch","Hallo, ik ben STARC, je financiële assistent."],
["sv-SE","Svenska","Swedia","Swedish","Hej, jag är STARC, din ekonomiassistent."],
["el-GR","Ελληνικά","Yunani","Greek","Γεια σας, είμαι ο STARC, ο οικονομικός σας βοηθός."],
["th-TH","ไทย","Thailand","Thai","สวัสดี ฉันคือ STARC ผู้ช่วยด้านการเงินของคุณ"],
["vi-VN","Tiếng Việt","Vietnam","Vietnamese","Xin chào, tôi là STARC, trợ lý tài chính của bạn."],
["fil-PH","Filipino","Filipina","Filipino","Kumusta, ako si STARC, ang iyong katulong sa pananalapi."]
];
const base=c=>String(c||"").toLowerCase().replace("_","-").split("-")[0].replace(/^in$/,"id").replace(/^iw$/,"he").replace(/^tl$/,"fil").replace(/^nb$/,"no");
const byBase=b=>LANGS.find(l=>base(l[0])===b);
const lname=l=>en()?l[3]:l[2];

/* ---------- deteksi bahasa ---------- */
const SW={
  id:"yang dan di ke dari untuk dengan ini itu saya aku kamu tidak bulan sudah akan pada adalah bisa ada sisa catat berapa".split(" "),
  en:"the and is to of for you your this that with have are was my it in on not be can how what".split(" "),
  es:"el la los las de que y en un una es por con para no se su mi te hola soy tu estoy eres gracias".split(" "),
  pt:"o a os as de que e em um uma é por com para não você mais está".split(" "),
  fr:"le la les des de et en un une est pour avec pas vous je ce qui".split(" "),
  de:"der die das und ist ein eine nicht ich du mit für auf den zu".split(" "),
  it:"il lo la gli di che e un una è per con non sono questo".split(" "),
  nl:"de het een en is van voor met niet ik je dat op".split(" "),
  tr:"ve bir bu için ile değil ben sen çok daha ne".split(" "),
  pl:"i w nie na się jest to że z do jak".split(" "),
  sv:"och är det att en ett inte jag på av med".split(" "),
  ms:"yang dan untuk dengan saya anda tidak ini itu adalah boleh akan kami".split(" ")
};
function detect(text){
  const s=String(text||"");
  if(/[\u3040-\u30ff]/.test(s))return "ja";
  if(/[\uac00-\ud7af]/.test(s))return "ko";
  if(/[\u4e00-\u9fff]/.test(s))return "zh";
  if(/[\u0e00-\u0e7f]/.test(s))return "th";
  if(/[\u0900-\u097f]/.test(s))return "hi";
  if(/[\u0980-\u09ff]/.test(s))return "bn";
  if(/[\u0b80-\u0bff]/.test(s))return "ta";
  if(/[\u0600-\u06ff]/.test(s))return "ar";
  if(/[\u0590-\u05ff]/.test(s))return "he";
  if(/[\u0370-\u03ff]/.test(s))return "el";
  if(/[\u0400-\u04ff]/.test(s))return /[іїєґ]/i.test(s)?"uk":"ru";
  if(/[đơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỷỹỵ]/i.test(s))return "vi";
  const ws=s.toLowerCase().match(/[a-zà-ÿğışłąęśźżć]+/g)||[];if(!ws.length)return null;
  let best=null,bs=0;
  for(const k in SW){let n=0;for(const w of ws)if(SW[k].includes(w))n++;
    if(k==="ms")n*=.9;if(n>bs){bs=n;best=k}}
  if(bs>=1&&(bs/ws.length>=.12||bs>=2))return best==="ms"?"id":best;
  return null;
}

/* ---------- suara perangkat ---------- */
let voices=[];
function loadVoices(){try{voices=syn?syn.getVoices():[]}catch(e){voices=[]}}
if(syn){loadVoices();syn.addEventListener&&syn.addEventListener("voiceschanged",()=>{loadVoices();fillVoices()})}
const prefs=()=>{try{return JSON.parse(LS("starsave:vprefs")||"{}")}catch(e){return {}}};
const rate=()=>{const r=parseFloat(LS("starsave:vrate"));return r>=.5&&r<=1.6?r:1};
const micCode=()=>LS("starsave:vlang")||"";
function vFor(b){return voices.filter(v=>base(v.lang)===b)}
function score(v,code){
  let s=0;const n=(v.name+" "+v.voiceURI).toLowerCase();
  if(/natural|neural|premium|enhanced|siri|online/.test(n))s+=3;
  if(/google/.test(n))s+=2;
  if(v.lang.replace("_","-").toLowerCase()===String(code).toLowerCase())s+=2;
  if(v.default)s+=1;
  return s;
}
function pickVoice(b,code){
  const list=vFor(b);if(!list.length)return null;
  const pref=prefs()[b];if(pref){const v=list.find(x=>x.voiceURI===pref);if(v)return v}
  return list.slice().sort((x,y)=>score(y,code||b)-score(x,code||b))[0];
}
function langCode(b){const l=byBase(b);return l?l[0]:b}

/* ---------- bicara ---------- */
function clean(t,b){
  return String(t)
    .replace(/Rp\s?([\d.]+)/g,(m,n)=>n.replace(/\./g,"")+(b==="id"||b==="en"?" rupiah":" IDR"))
    .replace(/[\u2022\u00b7]/g,", ").replace(/\n+/g,". ").replace(/[\u201c\u201d"]/g,"").replace(/\s+/g," ").trim();
}
function speak(text,force){
  if(!syn||!text)return 0;
  try{syn.cancel()}catch(e){}
  const app=en()?"en":"id";
  const parts=String(text).replace(/\n+/g,". \n").match(/[^.!?\u3002\uff01\uff1f\n]+[.!?\u3002\uff01\uff1f]*/g)||[String(text)];
  let n=0;
  parts.forEach(p=>{
    p=p.trim();if(!p)return;
    const b=force||detect(p)||app,u=new SpeechSynthesisUtterance(clean(p,b));
    const v=pickVoice(b,langCode(b));
    u.lang=v?v.lang:langCode(b);if(v)u.voice=v;
    u.rate=rate();
    try{syn.speak(u);n++}catch(e){}
  });
  return n;
}
window.stSpeak=t=>speak(t);

/* ---------- mikrofon: bahasa pilihan ---------- */
window.stMicLang=()=>micCode()||(en()?"en-US":"id-ID");

/* ---------- dropdown kustom (bukan select bawaan browser) ---------- */
const CHEV='<svg class="vc" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>';
const OPEN=new Set();
document.addEventListener("pointerdown",e=>{OPEN.forEach(s=>{if(!s.el.contains(e.target))s.close()})});
function Sel(el,onpick){
  el.classList.add("vsel");
  el.innerHTML='<button type="button" class="vsb" aria-haspopup="listbox" aria-expanded="false"><span class="vt"></span>'+CHEV+'</button><ul class="vsl" role="listbox" tabindex="-1" hidden></ul>';
  const b=el.querySelector(".vsb"),ul=el.querySelector(".vsl"),me={el};let opts=[],val="",hi=0;
  const label=()=>{const o=opts.find(x=>x.v===val)||opts[0];b.querySelector(".vt").textContent=o?o.t:""};
  const paint=()=>{
    ul.innerHTML=opts.map((o,i)=>`<li role="option" data-i="${i}" aria-selected="${o.v===val}" class="${o.v===val?"sel":""}${i===hi?" hi":""}"><span>${esc(o.t)}</span>${o.s?`<small>${esc(o.s)}</small>`:""}</li>`).join("");
    const h=ul.querySelector(".hi");if(h&&!ul.hidden)h.scrollIntoView({block:"nearest"});
  };
  me.close=()=>{ul.hidden=true;b.setAttribute("aria-expanded","false");el.classList.remove("open");OPEN.delete(me)};
  const show=()=>{OPEN.forEach(s=>s!==me&&s.close());hi=Math.max(0,opts.findIndex(o=>o.v===val));ul.hidden=false;b.setAttribute("aria-expanded","true");el.classList.add("open");OPEN.add(me);paint();const h=ul.querySelector(".sel");if(h)ul.scrollTop=Math.max(0,h.offsetTop-ul.clientHeight/2+h.clientHeight/2)};
  const pickAt=i=>{const o=opts[i];if(!o)return;val=o.v;label();me.close();onpick&&onpick(val)};
  b.onclick=()=>ul.hidden?show():me.close();
  ul.addEventListener("click",e=>{const li=e.target.closest("li");if(li)pickAt(+li.dataset.i)});
  b.addEventListener("keydown",e=>{
    if(ul.hidden){if(["ArrowDown","ArrowUp","Enter"," "].includes(e.key)){e.preventDefault();show()}return}
    if(e.key==="ArrowDown"){e.preventDefault();hi=Math.min(opts.length-1,hi+1);paint()}
    else if(e.key==="ArrowUp"){e.preventDefault();hi=Math.max(0,hi-1);paint()}
    else if(e.key==="Enter"||e.key===" "){e.preventDefault();pickAt(hi)}
    else if(e.key==="Escape"||e.key==="Tab"){if(e.key==="Escape"){e.preventDefault();e.stopPropagation()}me.close()}
  });
  me.set=(o,v)=>{opts=o;val=v;label();if(!ul.hidden)paint()};
  me.val=()=>val;
  return me;
}

/* ---------- panel ---------- */
let panel,open=false;
const GLOBE='<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.6 2.7 3.9 5.7 3.9 9s-1.300 6.300-3.900 9c-2.600-2.700-3.900-5.700-3.900-9S9.400 5.700 12 3z"/></svg>';
function curCode(){return micCode()||(en()?"en-US":"id-ID")}
let SL,SV;
function fillLangs(){
  if(!SL)return;
  SL.set([{v:"",t:T("Ikuti bahasa aplikasi","Follow app language")}].concat(LANGS.map(l=>({v:l[0],t:l[1],s:lname(l)}))),micCode());
}
function fillVoices(){
  if(!SV)return;
  const b=base(curCode()),list=vFor(b),p=prefs()[b]||"";
  SV.set([{v:"",t:T("Otomatis (terbaik)","Automatic (best)")}].concat(list.map(v=>({v:v.voiceURI,t:v.name,s:v.lang}))),list.some(v=>v.voiceURI===p)?p:"");
  const note=document.getElementById("vn");if(!note)return;
  if(!syn)note.textContent=T("Browser ini tidak mendukung suara.","This browser doesn\u2019t support speech."),note.className="warn";
  else if(!list.length)note.textContent=T("Perangkat belum punya suara untuk bahasa ini. Pasang lewat pengaturan suara perangkat.","This device has no voice for this language yet. Install one in your device\u2019s speech settings."),note.className="warn";
  else note.textContent=T(list.length+" suara tersedia di perangkat ini.",list.length+" voices on this device."),note.className="";
}
function badge(){
  const bt=document.getElementById("stlang");if(!bt)return;
  const c=micCode();bt.innerHTML=GLOBE+(c?"<b>"+base(c).toUpperCase()+"</b>":"");
  bt.setAttribute("aria-label",T("Bahasa dan suara","Language and voice"));
}
function build(){
  const mic=document.getElementById("stmic");if(!mic||document.getElementById("stlang"))return;
  const bt=document.createElement("button");bt.id="stlang";bt.type="button";bt.setAttribute("aria-expanded","false");bt.setAttribute("aria-controls","stvp");
  mic.parentNode.insertBefore(bt,mic);
  panel=document.createElement("div");panel.id="stvp";panel.hidden=true;panel.setAttribute("data-notr","");
  panel.innerHTML=`<div class="vfd"><span id="vl1"></span><div id="vl"></div></div><div class="vfd"><span id="vv1"></span><div id="vv"></div></div><div class="vfd"><span id="vr1"></span><div class="vrg"><input type="range" id="vr" min="0.6" max="1.4" step="0.05" aria-labelledby="vr1"><b id="vrv"></b></div></div><div class="vrow"><button type="button" id="vt"></button><small id="vn"></small></div>`;
  const stin=document.querySelector("#stdlg .stin");stin.parentNode.insertBefore(panel,stin);
  const labels=()=>{
    document.getElementById("vl1").textContent=T("Bahasa","Language");document.getElementById("vv1").textContent=T("Suara","Voice");document.getElementById("vr1").textContent=T("Kecepatan","Speed");
    document.getElementById("vt").textContent=T("Coba suara","Test voice");
    const r=document.getElementById("vr");r.value=rate();paintRate();
    fillLangs();fillVoices();badge();
  };
  SL=Sel(document.getElementById("vl"),v=>{LS("starsave:vlang",v);fillVoices();badge()});
  SV=Sel(document.getElementById("vv"),v=>{const p=prefs(),b=base(curCode());if(v)p[b]=v;else delete p[b];LS("starsave:vprefs",JSON.stringify(p))});
  const paintRate=()=>{const r=document.getElementById("vr");document.getElementById("vrv").textContent=(+r.value).toFixed(2)+"x";r.style.setProperty("--p",((r.value-r.min)/(r.max-r.min)*100)+"%")};
  bt.onclick=()=>{open=!open;panel.hidden=!open;bt.classList.toggle("on",open);bt.setAttribute("aria-expanded",String(open));if(open){labels();loadVoices();fillVoices()}};
  panel.querySelector("#vr").oninput=e=>{LS("starsave:vrate",e.target.value);paintRate()};
  panel.querySelector("#vt").onclick=()=>{const c=curCode(),l=LANGS.find(x=>x[0]===c)||byBase(base(c))||LANGS[0];speak(l[4],base(l[0]))};
  document.getElementById("stdlg").addEventListener("close",()=>{open=false;panel.hidden=true;bt.classList.remove("on");OPEN.forEach(x=>x.close())});
  badge();
}
build();

/* ---------- perintah suara lewat chat ---------- */
const NAMES={};LANGS.forEach(l=>{[l[1],l[2],l[3]].forEach(n=>NAMES[n.toLowerCase().replace(/\s*\(.*\)/,"")]=l[0])});
Object.assign(NAMES,{cina:"zh-CN",tionghoa:"zh-CN",chinese:"zh-CN",japan:"ja-JP",korea:"ko-KR",arabic:"ar-SA",inggris:"en-US",thai:"th-TH",india:"hi-IN",spanyol:"es-ES",portugis:"pt-BR",prancis:"fr-FR",jerman:"de-DE",rusia:"ru-RU",turki:"tr-TR",belanda:"nl-NL",italia:"it-IT",melayu:"ms-MY",indonesia:"id-ID"});
const prev=window.stLocal;
window.stLocal=function(text){
  const raw=String(text||"").trim(),t=raw.toLowerCase();
  let m=raw.match(/^(?:tolong\s+)?(ucapkan|bacakan|katakan|say|speak|read aloud|pronounce)\s+(.+)$/i);
  if(m&&!/^(in|to|dalam|ke)\s+\S+/i.test(m[2])&&!/\b(dalam|in)\s+bahasa\b/i.test(m[2])){
    const s=m[2].replace(/^["\u201c']|["\u201d']$/g,""),b=detect(s)||(en()?"en":"id"),l=byBase(b);
    const n=speak(s,b);
    return {reply:n?T("Oke, kuucapkan dalam bahasa "+(l?lname(l):b)+".","Okay, saying it in "+(l?lname(l):b)+"."):T("Perangkat ini tidak mendukung suara.","This device doesn\u2019t support speech."),actions:[]};
  }
  m=t.match(/\b(?:suara|voice|bicara|ngomong|speak|mikrofon|mic|dengar|listen|bahasa suara)\b.*\b(?:bahasa|ke|in|to|jadi)\s+([a-z\u00e0-\u00ff ]{3,20})\s*$/)||t.match(/^(?:bahasa|language)\s+(?:suara|voice|mikrofon|mic)\s+([a-z ]{3,20})$/);
  if(m){
    const nm=m[1].trim().replace(/^bahasa\s+/,""),code=NAMES[nm]||NAMES[nm.split(" ")[0]];
    if(code){LS("starsave:vlang",code);badge();fillVoices();const l=LANGS.find(x=>x[0]===code);speak(l[4],base(code));
      return {reply:T("Oke, bahasa suara dan mikrofon sekarang "+l[1]+". Kamu bisa mengubahnya lewat ikon globe di bawah.","Okay, voice and mic language is now "+l[1]+". You can change it with the globe icon below."),actions:[]};}
  }
  return prev(text);
};
window.STARC_VOICE={detect,speak,voices:()=>voices.map(v=>v.lang+" "+v.name),langs:LANGS.length};
})();
