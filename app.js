const CATS={expense:[["Makanan","food","#ff9f0a"],["Transportasi","bus","#14b8a6"],["Belanja","bag","#ff375f"],["Tagihan","receipt","#5e5ce6"],["Hiburan","film","#bf5af2"],["Kesehatan","heart","#30d158"],["Lainnya","box","#8e8e93"]],income:[["Gaji","cash","#30d158"],["Bonus","gift","#64d2ff"],["Lainnya","box","#8e8e93"]]};
let KEY="starsave:tx:guest";
const $=id=>document.getElementById(id);
const I=k=>`<svg class="ic"><use href="#i-${k}"/></svg>`;
const IA=k=>`<svg class="im"><use href="#x-${k}"/></svg>`;
const rp=n=>new Intl.NumberFormat("id-ID",{style:"currency",currency:"IDR",maximumFractionDigits:0}).format(n).replace(/\s/g," ");
const pad=n=>String(n).padStart(2,"0");
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const meta=(type,name)=>CATS[type].find(c=>c[0]===name)||["","box","#8e8e93"];
let hap=(()=>{try{return localStorage.getItem("starsave:hap")!=="0"}catch(e){return true}})();
const buzz=ms=>{try{hap&&navigator.vibrate&&navigator.vibrate(ms)}catch(e){}};
function load(){try{const v=JSON.parse(localStorage.getItem(KEY)||"[]");return Array.isArray(v)?v:[]}catch(e){return[]}}
function persist(){try{localStorage.setItem(KEY,JSON.stringify(txs))}catch(e){}}
let txs=load(),now=new Date(),cur=new Date(now.getFullYear(),now.getMonth(),1);
let formType="expense",formCat=null,editId=null,delArmed=false;

function countUp(el,to){
  if(hideBal){el._v=to;el.textContent="Rp ••••••";return}
  const from=el._v||0;el._v=to;if(from===to){el.textContent=rp(to);return}
  const t0=performance.now(),d=650;
  (function f(t){const p=Math.min(1,(t-t0)/d),e=1-Math.pow(1-p,4);
    el.textContent=rp(Math.round(from+(to-from)*e));if(p<1)requestAnimationFrame(f)})(t0);
}
function render(anim){
  const pre=cur.getFullYear()+"-"+pad(cur.getMonth()+1);
  $("mlabel").textContent=cur.toLocaleDateString(LOC(),{month:"long",year:"numeric"});
  const list=txs.filter(t=>t.date.startsWith(pre)).sort((a,b)=>b.date.localeCompare(a.date)||b.id.localeCompare(a.id));
  const inc=list.filter(t=>t.type==="income").reduce((s,t)=>s+t.amount,0);
  const exp=list.filter(t=>t.type==="expense").reduce((s,t)=>s+t.amount,0);
  countUp($("bal"),inc-exp);countUp($("inc"),inc);countUp($("exp"),exp);dash(inc,exp,list.length);grp(list,inc);cal(list);rec(list);bud(list);if($("t-reports").classList.contains("on"))rpt();if($("t-export").classList.contains("on"))xinfo();
  const by={};list.filter(t=>t.type==="expense").forEach(t=>by[t.category]=(by[t.category]||0)+t.amount);
  const rows=Object.entries(by).sort((a,b)=>b[1]-a[1]);
  const en=anim?" enter":"";
  $("cats").innerHTML=rows.length?`<h2>Pengeluaran per kategori</h2><div class="card${en}">`+rows.map(([n,v])=>{const m=meta("expense",n);
    return `<div class="cat"><div class="t"><span class="ico" style="background:${m[2]}26;color:${m[2]}">${IA(m[1])}</span><span>${esc(n)}</span><span>${rp(v)}</span></div><div class="bar"><i data-w="${exp?Math.round(v/exp*100):0}" style="background:${m[2]}"></i></div></div>`}).join("")+"</div>":'<div class="card"><div class="empty"><i>'+I("chart")+'</i>Belum ada pengeluaran bulan ini.</div></div>';
  requestAnimationFrame(()=>requestAnimationFrame(()=>document.querySelectorAll(".bar i").forEach(i=>i.style.width=i.dataset.w+"%")));
  $("list").innerHTML=list.length?list.map((t,i)=>{
    const m=meta(t.type,t.category),inc=t.type==="income";
    const d=new Date(t.date+"T00:00:00").toLocaleDateString(LOC(),{weekday:"short",day:"numeric",month:"short"});
    return `<div class="item${en}" data-id="${t.id}" style="--i:${Math.min(i,10)}"><button class="del">Hapus</button><div class="fg"><span class="ico" style="background:${m[2]}26;color:${m[2]}">${IA(m[1])}</span><div class="info"><div>${esc(t.category)}</div><small>${d}${t.note?" • "+esc(t.note):""}</small></div><b class="${inc?"pos":""}">${inc?"+":"−"}${rp(t.amount)}</b></div></div>`}).join("")
    :'<div class="empty"><i>'+I("star")+'</i>Belum ada transaksi bulan ini.<br>Ketuk + untuk menambah.</div>';
}

function chips(){
  $("chips").innerHTML=CATS[formType].map(c=>`<button class="chip${formCat===c[0]?" on":""}" data-c="${c[0]}"><span style="color:${c[2]}">${IA(c[1])}</span>${c[0]}</button>`).join("");
}
function setType(t,cat){formType=t;formCat=cat||null;$("seg").dataset.v=t;chips()}
function openForm(id){
  editId=id||null;delArmed=false;$("err").textContent="";
  const t=id?txs.find(x=>x.id===id):null;
  $("dtitle").textContent=t?"Ubah Transaksi":"Transaksi Baru";
  setType(t?t.type:"expense",t&&t.category);
  $("amt").value=t?t.amount:"";$("note").value=t?t.note:"";
  const same=cur.getMonth()===now.getMonth()&&cur.getFullYear()===now.getFullYear();
  $("date").value=t?t.date:(same?now.getFullYear()+"-"+pad(now.getMonth()+1)+"-"+pad(now.getDate()):cur.getFullYear()+"-"+pad(cur.getMonth()+1)+"-01");
  $("del").hidden=!t;$("del").textContent="Hapus Transaksi";
  $("dlg").classList.remove("closing");$("dlg").showModal();
  if(!t)setTimeout(()=>$("amt").focus({preventScroll:true}),350);
}
function closeForm(){
  const d=$("dlg");d.classList.add("closing");
  d.addEventListener("animationend",()=>{d.close();d.classList.remove("closing")},{once:true});
}
function fail(m){const e=$("err");e.textContent=m;e.classList.remove("shake");void e.offsetWidth;e.classList.add("shake");buzz(30)}

$("add").onclick=()=>openForm();$("add2").onclick=()=>{closeSide();openForm()};$("sscan").onclick=()=>{closeSide();openScan()};
$("prev").onclick=()=>{cur=new Date(cur.getFullYear(),cur.getMonth()-1,1);render(true)};
$("next").onclick=()=>{cur=new Date(cur.getFullYear(),cur.getMonth()+1,1);render(true)};
$("tExp").onclick=()=>setType("expense");
$("tInc").onclick=()=>setType("income");
$("chips").onclick=e=>{const b=e.target.closest(".chip");if(b){formCat=b.dataset.c;chips();buzz(8)}};
$("cancel").onclick=closeForm;
$("dlg").addEventListener("cancel",e=>{e.preventDefault();closeForm()});
$("dlg").addEventListener("click",e=>{if(e.target===$("dlg"))closeForm()});
$("save").onclick=()=>{
  const amount=Math.round(Number($("amt").value));
  if(!(amount>0))return fail("Isi jumlah lebih dari 0.");
  if(!formCat)return fail("Pilih kategori dulu.");
  if(!$("date").value)return fail("Pilih tanggal.");
  const data={type:formType,amount,category:formCat,date:$("date").value,note:$("note").value.trim()};
  if(editId)txs=txs.map(t=>t.id===editId?{...t,...data}:t);
  else txs.push({id:Date.now().toString(36)+Math.random().toString(36).slice(2,6),...data});
  persist();buzz(15);
  const [y,m]=data.date.split("-").map(Number);cur=new Date(y,m-1,1);
  closeForm();render(false);
};
$("del").onclick=()=>{
  if(!delArmed){delArmed=true;$("del").textContent="Yakin? Ketuk lagi untuk menghapus";return}
  txs=txs.filter(t=>t.id!==editId);persist();buzz(20);closeForm();render(false);
};

/* dashboard */
let hideBal=false;try{hideBal=localStorage.getItem("starsave:hide")==="1"}catch(e){}
const TT={home:"Dashboard",goals:"Goals",assets:"Aset",reports:"Laporan",export:"Ekspor",sum:"Ringkasan",tx:"Transaksi",me:"Profil"};
function showTab(t){
  document.querySelectorAll(".tab").forEach(e=>e.classList.toggle("on",e.id==="t-"+t));
  document.querySelectorAll("[data-tab]").forEach(b=>b.classList.toggle("on",b.dataset.tab===t));
  $("ttl").textContent=TT[t];$("monthbar").hidden=t==="me"||t==="goals"||t==="assets";$("hello").hidden=!(t==="home"||t==="goals"||t==="assets"||t==="reports"||t==="export");$("hello").textContent=t==="goals"?"Mimpi besar, mulai dari recehan.":t==="assets"?"Pantau kekayaanmu, satu tempat.":t==="reports"?"Pahami arus uangmu dari waktu ke waktu.":t==="export"?"Simpan datamu ke file.":GREET;$("agoal").hidden=t!=="goals";$("aast").hidden=t!=="assets";if(t==="goals")renderGoals();if(t==="assets")renderAssets();if(t==="reports")rpt();if(t==="export"){xinfo();dls().then(d=>{$("xnote").textContent=d?"Cadangan JSON selalu berisi semua data. PDF, Excel, dan CSV mengikuti periode di atas.":"Ekspor file hanya tersedia saat halaman dibuka di claude.ai.";$("xl").classList.toggle("off",!d)})}
  $("nav").querySelector("b").textContent=TT[t];tabNow=t;syncSide();if(t==="me")pfSync();scrollTo(0,0);
}
function dash(inc,exp,n){
  const pct=inc>0?Math.min(100,Math.round(exp/inc*100)):(exp>0?100:0);
  $("dkbar").style.width=pct+"%";
  $("dkmsg").textContent=!n?"Belum ada transaksi bulan ini.":exp===0?"Belum ada pengeluaran bulan ini.":inc===0?"Catat pemasukan supaya sisa saldo terbaca.":inc-exp<0?"Pengeluaran sudah melebihi pemasukan.":"Sisa "+(100-pct)+"% dari pemasukan.";
  const dim=new Date(cur.getFullYear(),cur.getMonth()+1,0).getDate();
  const t0=new Date(now.getFullYear(),now.getMonth(),1),c0=cur.getTime();
  const day=c0<t0.getTime()?dim:c0>t0.getTime()?0:now.getDate();
  $("rday").textContent=day;$("rng").style.setProperty("--p",Math.round(day/dim*100));
  $("pgtxt").textContent=exp===0?"Belum ada pengeluaran bulan ini.":(inc>0?"Terpakai "+pct+"% dari pemasukan. ":"")+(day>0?"Rata-rata "+rp(Math.round(exp/day))+" per hari.":"");
  $("eye").innerHTML=I(hideBal?"eyeoff":"eye");
}
const MENU=[["swap","Transaksi","tx"],["chart","Ringkasan","sum"],["pie","Budget","bud"],["camera","Scanner","scan"],["target","Goals","goals"],["bank","Aset","assets"],["book","Laporan","reports"],["download","Ekspor","export"]];
$("mg").innerHTML=MENU.map(m=>`<button class="mi" data-t="${m[2]||""}" data-n="${m[1]}"><span class="c">${I(m[0])}</span>${m[1]}${m[2]?"":"<u>Segera</u>"}</button>`).join("");
$("mg").onclick=e=>{const b=e.target.closest(".mi");if(!b)return;if(b.dataset.t==="bud")openBud();else if(b.dataset.t==="scan")openScan();else if(b.dataset.t)showTab(b.dataset.t);else toast(b.dataset.n+" segera hadir.")};
document.querySelectorAll("[data-tab]").forEach(b=>b.onclick=()=>{showTab(b.dataset.tab);closeSide();buzz(8)});
$("eye").onclick=()=>{hideBal=!hideBal;try{localStorage.setItem("starsave:hide",hideBal?"1":"")}catch(e){}render(false)};
/* tema gelap dan panduan: lihat blok di bawah */

/* porsi 50/30/20, kalender aktivitas, transaksi terbaru */
const NEED=["Makanan","Transportasi","Tagihan","Kesehatan"];
const cmp=n=>{const a=Math.abs(n),s=n<0?"-":"+";return a>=1e6?s+(Math.round(a/1e5)/10).toString().replace(".",",")+"JT":a>=1e3?s+Math.round(a/1e3)+"RB":s+a};
function grp(list,inc){
  const pre=cur.getFullYear()+"-"+pad(cur.getMonth()+1),day=+$("rday").textContent,dim=new Date(cur.getFullYear(),cur.getMonth()+1,0).getDate();
  $("pgtxt").textContent="Hari "+day+" dari "+dim;
  let need=0,want=0;list.filter(t=>t.type==="expense").forEach(t=>NEED.includes(t.category)?need+=t.amount:want+=t.amount);
  const save=goals.flatMap(g=>g.dep||[]).filter(d=>d.d.startsWith(pre)).reduce((s,d)=>s+d.a,0);
  const rows=[["KEBUTUHAN",need,inc*.5,"#c26bdb",0],["KEINGINAN",want,inc*.3,"#ff9f0a",0],["TABUNGAN",save,inc*.2,"#30d158",1]];
  $("pgb").innerHTML=rows.map(([n,v,al,col,sv])=>{
    const p=al>0?v/al*100:0,sh=Math.round(p);
    const st=sv?(v===0?"Belum nabung nih?":p>=100?"Target tercapai":"Terus semangat"):al<=0?"Belum ada pemasukan":p>100?"Melebihi porsi":p>=80?"Hati-hati":"Masih aman";
    return `<div class="gr"><div class="grh"><b>${n}</b><small>${st}</small><span>${sh}%</span></div><div class="grb"><i data-w="${Math.min(100,sh)}" style="background:${!sv&&p>100?"#ff3b30":col}"></i></div></div>`}).join("")
   +'<p class="gnote">'+(inc>0?"Porsi 50/30/20 dari pemasukan bulan ini.":"Catat pemasukan untuk melihat porsi 50/30/20.")+"</p>";
  requestAnimationFrame(()=>requestAnimationFrame(()=>document.querySelectorAll(".grb i").forEach(i=>i.style.width=i.dataset.w+"%")));
}
function cal(list){
  const pre=cur.getFullYear()+"-"+pad(cur.getMonth()+1),dim=new Date(cur.getFullYear(),cur.getMonth()+1,0).getDate();
  const off=(new Date(cur.getFullYear(),cur.getMonth(),1).getDay()+6)%7,by={};
  list.forEach(t=>{const e=by[t.date]=by[t.date]||{n:0,c:0};e.n+=t.type==="income"?t.amount:-t.amount;e.c++});
  const isNow=cur.getFullYear()===now.getFullYear()&&cur.getMonth()===now.getMonth(),ms=cur.toLocaleDateString(LOC(),{month:"short"});
  $("clm").textContent=cur.toLocaleDateString(LOC(),{month:"long",year:"numeric"});
  let h=["SN","SL","RB","KM","JM","SB","MG"].map(w=>`<div class="cw">${w}</div>`).join("")+'<div class="cd2 blank"></div>'.repeat(off);
  for(let d=1;d<=dim;d++){
    const e=by[pre+"-"+pad(d)];
    h+=`<div class="cd2${e?" has":""}${isNow&&d===now.getDate()?" tod":""}"${e?` data-t="${d} ${ms}: ${e.n<0?"−":"+"}${rp(Math.abs(e.n))} · ${e.c} transaksi"`:""}>${d}${e?`<em class="${e.n<0?"n":"p"}">${cmp(e.n)}</em>`:""}</div>`;
  }
  $("cg").innerHTML=h;
}
$("cg").onclick=e=>{const c=e.target.closest(".cd2.has");if(c)toast(c.dataset.t)};
function rec(list){
  $("rec").innerHTML=list.length?list.slice(0,5).map(t=>{
    const m=meta(t.type,t.category),inc=t.type==="income",d=new Date(t.date+"T00:00:00").toLocaleDateString(LOC(),{day:"numeric",month:"short"});
    return `<div class="rc"><span class="ico" style="background:${m[2]}26;color:${m[2]}">${IA(m[1])}</span><div class="rci"><b>${esc(t.category)}</b><small>${d}${t.note?" · "+esc(t.note):""}</small></div><b class="${inc?"pos":""}">${inc?"+":"−"}${rp(t.amount)}</b></div>`}).join("")
  :'<div class="empty" style="padding:24px 16px">Belum ada transaksi bulan ini.</div>';
}
$("seeall").onclick=()=>showTab("tx");

/* chip bisa digeser dengan mouse (drag dan roda mouse) */
document.querySelectorAll(".chips").forEach(el=>{
  let down=false,sx=0,sl=0,moved=false;
  el.addEventListener("pointerdown",e=>{if(e.pointerType!=="mouse"||e.button!==0)return;down=true;moved=false;sx=e.clientX;sl=el.scrollLeft});
  addEventListener("pointermove",e=>{if(!down)return;const dx=e.clientX-sx;if(Math.abs(dx)>4)moved=true;if(moved){el.scrollLeft=sl-dx;el.classList.add("drag")}});
  const up=()=>{down=false;el.classList.remove("drag")};
  addEventListener("pointerup",up);addEventListener("pointercancel",up);
  el.addEventListener("click",e=>{if(moved){e.stopPropagation();e.preventDefault();moved=false}},true);
  el.addEventListener("wheel",e=>{if(el.scrollWidth>el.clientWidth&&Math.abs(e.deltaY)>Math.abs(e.deltaX)){el.scrollLeft+=e.deltaY;e.preventDefault()}},{passive:false});
});

/* tema gelap */
let theme="light";try{theme=localStorage.getItem("starsave:theme")||"light"}catch(e){}
const mqd=window.matchMedia?matchMedia("(prefers-color-scheme: dark)"):null;
const isDark=()=>theme==="dark"||(theme==="auto"&&!!mqd&&mqd.matches);
function applyTheme(){
  const d=isDark();document.documentElement.dataset.theme=d?"dark":"light";
  const m=document.querySelector('meta[name="theme-color"]');if(m)m.content=d?"#0d0f1c":"#f3f5fc";
  $("mb").innerHTML=I(d?"sun":"moon");
}
function setTheme(t){theme=t;try{localStorage.setItem("starsave:theme",t)}catch(e){}applyTheme();pfSync();buzz(8)}
if(mqd&&mqd.addEventListener)mqd.addEventListener("change",()=>{if(theme==="auto")applyTheme()});
$("mb").onclick=()=>setTheme(isDark()?"light":"dark");
$("thm").onclick=e=>{const b=e.target.closest("button");if(b)setTheme(b.dataset.t)};
applyTheme();

/* STARC: asisten pribadi */
const L2=(a,b)=>lang==="en"?b:a;
const rid2=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const mk2=d=>d.getFullYear()+"-"+pad(d.getMonth()+1);
let stTurns=[],stBusy=false,stCtl=null,stRec=null,stSm=null,stSmTried=false,stPend={},stVoice=false;
try{stVoice=localStorage.getItem("starsave:stv")==="1"}catch(e){}
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
async function stAI(){
  if(stSmTried)return stSm;stSmTried=true;
  try{stSm=window.claude?await claude.use("sample"):null}catch(e){stSm=null}
  return stSm;
}
function stStats(pre){
  const L=txs.filter(t=>t.date.startsWith(pre)),by={};
  L.filter(t=>t.type==="expense").forEach(t=>by[t.category]=(by[t.category]||0)+t.amount);
  const inc=L.filter(t=>t.type==="income").reduce((s,t)=>s+t.amount,0),exp=Object.values(by).reduce((s,v)=>s+v,0);
  return {inc,exp,by,bal:inc-exp};
}
function stCtx(){
  const a=stStats(mk2(now)),b=stStats(mk2(new Date(now.getFullYear(),now.getMonth()-1,1)));
  return {today:today(),kategori_pengeluaran:CATS.expense.map(c=>c[0]),kategori_pemasukan:CATS.income.map(c=>c[0]),jenis_aset:AT.map(t=>t[0]),
    bulan_ini:{pemasukan:a.inc,pengeluaran:a.exp,saldo:a.bal,per_kategori:a.by},bulan_lalu:{pemasukan:b.inc,pengeluaran:b.exp,per_kategori:b.by},
    budget:buds.map(x=>({kategori:x.category,batas:x.limit,terpakai:a.by[x.category]||0})),
    goals:goals.map(g=>({nama:g.name,target:g.target,terkumpul:gSaved(g),tenggat:g.deadline})),
    aset:assets.map(x=>({nama:x.name,jenis:x.type,nilai:x.value})),
    transaksi_terakhir:[...txs].sort((x,y)=>y.date.localeCompare(x.date)).slice(0,15).map(t=>({tanggal:t.date,tipe:t.type,kategori:t.category,jumlah:t.amount,catatan:t.note||""}))};
}
const stPrompt=()=>`Kamu adalah STARC, asisten pribadi di dalam aplikasi keuangan Starsave, mirip Siri tapi khusus untuk keuangan pengguna. Gaya: hangat, singkat, langsung ke inti (maksimal 3 kalimat). Balas dalam bahasa ${lang==="en"?"Inggris":"Indonesia"} kecuali pengguna menulis dalam bahasa lain. Kamu hanya tahu data Starsave di bawah ini dan tidak boleh mengarang angka. Kamu tidak bisa menghapus data, melakukan pembayaran, atau mengakses hal di luar aplikasi; katakan terus terang kalau diminta.
DATA (Rupiah): ${JSON.stringify(stCtx())}
Balas HANYA dengan satu objek JSON: {"reply":"teks balasan","actions":[]}
Aksi yang boleh dimasukkan ke "actions" (kosongkan jika tidak perlu):
{"type":"add_tx","tx_type":"expense atau income","amount":35000,"category":"salah satu kategori yang ada","date":"YYYY-MM-DD","note":"opsional"}
{"type":"add_budget","category":"kategori pengeluaran","limit":1000000}
{"type":"add_goal","name":"nama","target":5000000,"deadline":"YYYY-MM-DD atau kosong jika tidak ada"}
{"type":"add_deposit","goal":"nama goal yang sudah ada","amount":100000}
{"type":"add_asset","name":"nama","asset_type":"salah satu jenis_aset","value":1000000}
{"type":"update_asset","name":"nama aset yang sudah ada","value":1200000}
{"type":"navigate","tab":"home, tx, sum, goals, assets, reports, export, atau me"}
{"type":"open_scanner"}  {"type":"set_theme","theme":"light, dark, atau auto"}  {"type":"set_lang","lang":"id atau en"}
Aturan: aksi yang mengubah data hanya diusulkan, pengguna yang akan mengonfirmasi. Jika jumlah, kategori, atau tujuan belum jelas, tanyakan dulu dan kosongkan actions. Untuk pertanyaan tentang angka, jawab dari DATA dengan format Rp 1.234.567.`;
const stGoal=n=>{n=String(n||"").toLowerCase();return goals.find(g=>g.name.toLowerCase()===n)||goals.find(g=>g.name.toLowerCase().includes(n))};
const stAsset=n=>{n=String(n||"").toLowerCase();return assets.find(a=>a.name.toLowerCase()===n)||assets.find(a=>a.name.toLowerCase().includes(n))};
function stClean(a){
  if(!a||typeof a!=="object")return null;
  const n=v=>Math.round(Number(v)),D=/^\d{4}-\d{2}-\d{2}$/;
  switch(a.type){
    case"add_tx":{const t=a.tx_type==="income"?"income":"expense";if(!(n(a.amount)>0)||!CATS[t].some(c=>c[0]===a.category))return null;
      return {type:"add_tx",tx_type:t,amount:n(a.amount),category:a.category,date:D.test(a.date||"")?a.date:today(),note:String(a.note||"").slice(0,80)}}
    case"add_budget":return CATS.expense.some(c=>c[0]===a.category)&&n(a.limit)>0?{type:a.type,category:a.category,limit:n(a.limit)}:null;
    case"add_goal":return a.name&&n(a.target)>0&&(!a.deadline||D.test(a.deadline))?{type:a.type,name:String(a.name).slice(0,40),target:n(a.target),deadline:a.deadline||""}:null;
    case"add_deposit":{const g=stGoal(a.goal);return g&&n(a.amount)>0?{type:a.type,goal:g.name,amount:n(a.amount)}:null}
    case"add_asset":return a.name&&n(a.value)>=0&&Number.isFinite(n(a.value))?{type:a.type,name:String(a.name).slice(0,40),asset_type:AT.some(t=>t[0]===a.asset_type)?a.asset_type:"Lainnya",value:n(a.value)}:null;
    case"update_asset":{const x=stAsset(a.name);return x&&n(a.value)>=0?{type:a.type,name:x.name,value:n(a.value)}:null}
    case"navigate":return TT[a.tab]?{type:a.type,tab:a.tab}:null;
    case"open_scanner":return {type:a.type};
    case"set_theme":return ["light","dark","auto"].includes(a.theme)?{type:a.type,theme:a.theme}:null;
    case"set_lang":return ["id","en"].includes(a.lang)?{type:a.type,lang:a.lang}:null;
  }
  return null;
}
function stDesc(a){
  switch(a.type){
    case"add_tx":return (a.tx_type==="income"?L2("Pemasukan","Income"):L2("Pengeluaran","Expense"))+" "+rp(a.amount)+" \u00b7 "+a.category+(a.note?" \u00b7 "+a.note:"")+" \u00b7 "+gDate(a.date);
    case"add_budget":return L2("Budget ","Budget ")+a.category+": "+rp(a.limit)+L2(" per bulan"," per month");
    case"add_goal":return "Goal \u201c"+a.name+"\u201d: "+rp(a.target)+(a.deadline?L2(" sampai "," by ")+gDate(a.deadline):L2(" \u00b7 tanpa tenggat"," \u00b7 no deadline"));
    case"add_deposit":return L2("Setoran ","Deposit ")+rp(a.amount)+L2(" ke goal \u201c"," to goal \u201c")+a.goal+"\u201d";
    case"add_asset":return L2("Aset baru ","New asset ")+a.name+" ("+a.asset_type+"): "+rp(a.value);
    case"update_asset":return L2("Perbarui nilai ","Update value of ")+a.name+L2(" menjadi "," to ")+rp(a.value);
  }
  return "";
}
function stDo(a){
  switch(a.type){
    case"add_tx":{txs.push({id:rid2(),type:a.tx_type,amount:a.amount,category:a.category,date:a.date,note:a.note});persist();const [y,m]=a.date.split("-").map(Number);cur=new Date(y,m-1,1);render(true);break}
    case"add_budget":{const ex=buds.find(x=>x.category===a.category);if(ex)ex.limit=a.limit;else buds.push({id:rid2(),category:a.category,limit:a.limit});wr(BK,buds);render(false);break}
    case"add_goal":goals.push({id:rid2(),name:a.name,icon:"target",target:a.target,deadline:a.deadline,dep:[]});wr(GK,goals);renderGoals();break;
    case"add_deposit":{const g=stGoal(a.goal);if(!g)throw 0;(g.dep=g.dep||[]).push({id:rid2(),d:today(),a:a.amount});wr(GK,goals);renderGoals();break}
    case"add_asset":assets.push({id:rid2(),name:a.name,type:a.asset_type,value:a.value,goal:null,hist:[{d:today(),v:a.value}]});aSave();renderAssets();break;
    case"update_asset":{const x=stAsset(a.name);if(!x)throw 0;(x.hist=x.hist||[]).push({d:today(),v:a.value});x.value=a.value;aSave();renderAssets();break}
    case"navigate":showTab(a.tab);break;
    case"open_scanner":openScan();break;
    case"set_theme":setTheme(a.theme);break;
    case"set_lang":setLang(a.lang);relang();pfSync();break;
  }
}
/* mode dasar tanpa AI: perintah sederhana */
function stAmt(t){
  t=t.toLowerCase().replace(/rp\.?\s*/g,"");
  const m=t.match(/(\d{1,3}(?:[.,]\d{3})+|\d+(?:[.,]\d+)?)\s*(juta|jt|ribu|rb|k)\b/)||t.match(/(\d{1,3}(?:[.,]\d{3})+|\d+)()/);
  if(!m)return 0;
  const v=m[2]?parseFloat(m[1].replace(",","."))*({juta:1e6,jt:1e6,ribu:1e3,rb:1e3,k:1e3}[m[2]]):parseInt(m[1].replace(/[.,]/g,""),10);
  return Math.round(v)||0;
}
const STKW=[["Makanan",/makan|minum|kopi|nasi|ayam|bakso|jajan|resto|warteg|sarapan|lunch|dinner|food|coffee/],["Transportasi",/ojek|grab|gojek|bensin|bbm|parkir|tol\b|bus\b|kereta|krl|mrt|taksi|transport|fuel/],["Belanja",/belanja|beli|baju|sepatu|shopee|tokopedia|lazada|shopping/],["Tagihan",/listrik|wifi|internet|pulsa|paket data|pdam|tagihan|cicilan|sewa|kos\b|bill|rent/],["Hiburan",/nonton|film|bioskop|game|netflix|spotify|konser|hiburan|movie/],["Kesehatan",/obat|dokter|apotek|rumah sakit|klinik|vitamin|health/]];
const STNAV=[["home",/dashboard|beranda|home/],["tx",/transaksi|transactions/],["sum",/ringkasan|summary/],["goals",/goals?\b|target|tujuan/],["assets",/aset|asset/],["reports",/laporan|report/],["export",/ekspor|export/],["me",/profil|profile|pengaturan|settings/]];
function stLocal(text){
  const t=text.toLowerCase(),R=(reply,actions)=>({reply,actions:actions||[]});
  if(/scan|struk|scanner|receipt/.test(t))return R(L2("Oke, aku buka scanner struk.","Okay, opening the receipt scanner."),[{type:"open_scanner"}]);
  if(/mode gelap|tema gelap|dark mode|dark theme/.test(t))return R(L2("Siap, mode gelap aktif.","Done, dark mode on."),[{type:"set_theme",theme:"dark"}]);
  if(/mode terang|tema terang|light mode|light theme/.test(t))return R(L2("Siap, mode terang aktif.","Done, light mode on."),[{type:"set_theme",theme:"light"}]);
  if(/bahasa inggris|english/.test(t))return R("Switching to English.",[{type:"set_lang",lang:"en"}]);
  if(/bahasa indonesia|indonesian/.test(t))return R("Oke, ganti ke bahasa Indonesia.",[{type:"set_lang",lang:"id"}]);
  const amt=stAmt(t),q=/berapa|how much|\?/.test(t);
  if(/^(buka|open|ke|go to|lihat|tampilkan|show)\b/.test(t)&&!amt){const x=STNAV.find(n=>n[1].test(t));if(x)return R(L2("Oke, aku bukakan.","Sure, opening it."),[{type:"navigate",tab:x[0]}])}
  if(amt>0&&!q){
    const inc=/gaji|gajian|salary|bonus|thr\b|terima|dapat|masuk|income/.test(t),type=inc?"income":"expense";
    let cat=null;if(inc)cat=/bonus|thr/.test(t)?"Bonus":/gaji|salary/.test(t)?"Gaji":"Lainnya";else{const k=STKW.find(x=>x[1].test(t));cat=k?k[0]:"Lainnya"}
    let date=today();if(/kemarin|yesterday/.test(t)){const d=new Date(now.getFullYear(),now.getMonth(),now.getDate()-1);date=d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate())}
    const note=text.replace(/rp\.?\s*[\d.,]+|\d[\d.,]*\s*(juta|jt|ribu|rb|k)?\b/ig,"").replace(/\b(catat|tambah|tambahkan|bayar|beli|habis|keluar|kemarin|hari ini|pengeluaran|pemasukan|untuk|buat|record|add|spent|on)\b/ig,"").replace(/\s+/g," ").trim().slice(0,40);
    return R(L2("Oke, ini yang akan kucatat. Ketuk Jalankan kalau sudah benar.","Okay, here\u2019s what I\u2019ll log. Tap Run if it looks right."),[{type:"add_tx",tx_type:type,amount:amt,category:cat,date,note}]);
  }
  const s=stStats(mk2(now));
  if(/saldo|balance/.test(t))return R(L2("Saldo bulan ini "+rp(s.bal)+" (masuk "+rp(s.inc)+", keluar "+rp(s.exp)+").","This month\u2019s balance is "+rp(s.bal)+" (in "+rp(s.inc)+", out "+rp(s.exp)+")."));
  if(/boros|terbesar|paling|top category|biggest/.test(t)){const e=Object.entries(s.by).sort((a,b)=>b[1]-a[1])[0];return R(e?L2("Kategori terbesar bulan ini: "+e[0]+" ("+rp(e[1])+").","Biggest category this month: "+e[0]+" ("+rp(e[1])+")."):L2("Belum ada pengeluaran bulan ini.","No expenses this month."))}
  if(/pengeluaran|keluar|expense|spent|spending/.test(t))return R(L2("Pengeluaran bulan ini "+rp(s.exp)+".","You\u2019ve spent "+rp(s.exp)+" this month."));
  if(/pemasukan|income/.test(t))return R(L2("Pemasukan bulan ini "+rp(s.inc)+".","Income this month is "+rp(s.inc)+"."));
  if(/budget/.test(t))return R(buds.length?buds.map(b=>b.category+": "+rp(s.by[b.category]||0)+" / "+rp(b.limit)).join("\n"):L2("Belum ada budget.","No budgets yet."));
  if(/goal|target/.test(t))return R(goals.length?goals.map(g=>g.name+": "+Math.round(gSaved(g)/g.target*100)+"%").join("\n"):L2("Belum ada goal.","No goals yet."));
  if(/aset|asset/.test(t))return R(L2("Total aset "+rp(assets.reduce((x,a)=>x+a.value,0))+".","Total assets: "+rp(assets.reduce((x,a)=>x+a.value,0))+"."));
  return R(L2("Maaf, aku belum paham. Di mode dasar aku hanya mengerti perintah sederhana, misalnya \u201ccatat makan siang 35 ribu\u201d, \u201csaldo saya\u201d, atau \u201cbuka goals\u201d.","Sorry, I didn\u2019t get that. In basic mode I only understand simple commands like \u201clog lunch 35k\u201d, \u201cmy balance\u201d, or \u201copen goals\u201d."));
}
/* tampilan chat */
function addMsg(k,html,raw){
  const d=document.createElement("div");d.className="bub "+k;if(raw)d.innerHTML=html;else d.textContent=html;
  $("stm").appendChild(d);$("stm").scrollTop=$("stm").scrollHeight;return d;
}
function stChips(){
  const L=lang==="en"?["Log lunch 35k","How much did I spend this month?","What\u2019s my biggest category?","Open goals"]:["Catat makan siang 35 ribu","Berapa pengeluaranku bulan ini?","Kategori mana paling boros?","Buka goals"];
  $("stchips").innerHTML=L.map(x=>`<button>${esc(x)}</button>`).join("");
  $("sti").placeholder=L2("Tanya atau beri perintah ke STARC\u2026","Ask or tell STARC\u2026");
}
function stSub(){$("stsub").textContent=stSm?L2("Ditenagai Claude","Powered by Claude"):stSmTried?L2("Mode dasar \u00b7 perintah sederhana","Basic mode \u00b7 simple commands"):"\u2026"}
function stSpeak(t){
  if(!window.speechSynthesis||!t)return;
  try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(String(t).replace(/Rp\s?/g,lang==="en"?"rupiah ":"rupiah "));u.lang=lang==="en"?"en-US":"id-ID";speechSynthesis.speak(u)}catch(e){}
}
function stView(out,voice){
  const acts=(out.actions||[]).map(stClean).filter(Boolean).slice(0,5),imm=[],pend=[];
  acts.forEach(a=>(["navigate","open_scanner","set_theme","set_lang"].includes(a.type)?imm:pend).push(a));
  let html=esc(out.reply||L2("Siap.","Done.")).replace(/\n/g,"<br>");
  if(pend.length){const id="p"+rid2();stPend[id]=pend;html+=`<div class="sact">${pend.map(a=>`<div>${esc(stDesc(a))}</div>`).join("")}<div class="sbt"><button class="go" data-r="${id}">${L2("Jalankan","Run")}</button><button class="no" data-x="${id}">${L2("Batal","Cancel")}</button></div></div>`}
  addMsg("s",html,true);
  if(voice||stVoice)stSpeak(out.reply);
  imm.forEach(a=>{if(a.type==="navigate"||a.type==="open_scanner")setTimeout(()=>{closeST();stDo(a)},800);else stDo(a)});
}
async function stSend(text,voice){
  text=String(text||"").trim();if(!text||stBusy)return;
  stBusy=true;addMsg("u",text);$("sti").value="";
  const ty=document.createElement("div");ty.className="bub s typing";ty.innerHTML="<i></i><i></i><i></i>";$("stm").appendChild(ty);$("stm").scrollTop=$("stm").scrollHeight;
  const sm=await stAI();stSub();let out=null;
  if(sm){
    stTurns.push({role:"user",content:text});stCtl=new AbortController();
    try{
      const d=await sm.json([{role:"user",content:stPrompt()},...stTurns.slice(-10)],{modelTier:"quick",cache:false,signal:stCtl.signal});
      out={reply:String((d&&d.reply)||"").slice(0,900),actions:Array.isArray(d&&d.actions)?d.actions:[]};
      stTurns.push({role:"assistant",content:JSON.stringify({reply:out.reply})});
    }catch(e){
      stTurns.pop();const c=e&&e.code;
      if(c==="cancelled"){ty.remove();stBusy=false;stCtl=null;return}
      if(c==="rate_limited")out={reply:L2("Terlalu banyak permintaan. Coba lagi sebentar lagi.","Too many requests. Try again in a moment.")};
      else if(c==="not_granted"||c==="sampling_disabled"||c==="capability_disabled"){out=stLocal(text);out.reply+=L2("\n(Mode dasar: izin Claude tidak diberikan.)","\n(Basic mode: Claude access wasn\u2019t allowed.)")}
      else out=stLocal(text);
    }
    stCtl=null;
  }else out=stLocal(text);
  ty.remove();stView(out,voice);stBusy=false;
}
function stListen(){
  if(!SR)return toast(L2("Input suara tidak didukung di browser ini. Ketik saja ya.","Voice input isn\u2019t supported in this browser. Type instead."));
  if(stRec){stRec.stop();return}
  const r=new SR();r.lang=window.stMicLang?window.stMicLang():(lang==="en"?"en-US":"id-ID");r.interimResults=true;r.maxAlternatives=1;let fin="";
  r.onstart=()=>{$("stmic").classList.add("on");$("sti").placeholder=L2("Mendengarkan\u2026","Listening\u2026");buzz(10)};
  r.onresult=e=>{let t="";for(const x of e.results)t+=x[0].transcript;$("sti").value=t;fin=t};
  r.onerror=e=>{if(e.error==="not-allowed"||e.error==="service-not-allowed")toast(L2("Izin mikrofon ditolak atau diblokir di tampilan ini. Ketik saja ya.","Microphone permission was denied or blocked in this view. Type instead."));else if(e.error!=="no-speech"&&e.error!=="aborted")toast(L2("Suara tidak bisa diproses. Coba lagi.","Couldn\u2019t process the audio. Try again."))};
  r.onend=()=>{$("stmic").classList.remove("on");stRec=null;stChips();if(fin.trim())stSend(fin,true)};
  stRec=r;try{r.start()}catch(e){stRec=null}
}
function stVoiceUI(){$("stv").innerHTML=I(stVoice?"vol":"volx");$("stv").setAttribute("aria-pressed",String(stVoice))}
function openST(){
  closeSide();stChips();stSub();stVoiceUI();
  if(!$("stm").children.length)addMsg("s",L2("Hai! Aku STARC, asisten pribadimu di Starsave. Tanya soal keuanganmu atau suruh aku mencatat sesuatu, misalnya \u201ccatat makan siang 35 ribu\u201d.","Hi! I\u2019m STARC, your personal assistant in Starsave. Ask about your finances or tell me to log something, like \u201clog lunch 35k\u201d."));
  openSheet($("stdlg"));stAI().then(stSub);
  setTimeout(()=>$("sti").focus({preventScroll:true}),380);
}
function closeST(){if(stCtl)stCtl.abort();if(stRec)stRec.stop();try{speechSynthesis.cancel()}catch(e){}closeSheet($("stdlg"))}
$("orb").onclick=openST;
bindSheet($("stdlg"),$("stx"));$("stx").onclick=closeST;
$("stdlg").addEventListener("close",()=>{try{speechSynthesis.cancel()}catch(e){}if(stRec)stRec.stop()});
$("sts").onclick=()=>stSend($("sti").value,false);
$("sti").addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.isComposing){e.preventDefault();stSend($("sti").value,false)}});
$("stmic").onclick=stListen;
$("stchips").onclick=e=>{const b=e.target.closest("button");if(b)stSend(b.textContent,false)};
$("stv").onclick=()=>{stVoice=!stVoice;try{localStorage.setItem("starsave:stv",stVoice?"1":"0")}catch(e){}stVoiceUI();if(!stVoice)try{speechSynthesis.cancel()}catch(e){};buzz(8)};
$("stm").onclick=e=>{
  const r=e.target.closest("[data-r]"),x=e.target.closest("[data-x]");
  if(!r&&!x)return;const id=(r||x).dataset.r||(r||x).dataset.x,box=(r||x).closest(".sact"),list=stPend[id];if(!list)return;delete stPend[id];
  if(x){box.innerHTML="<div>"+L2("Dibatalkan.","Cancelled.")+"</div>";return}
  const done=[];let bad=false;
  list.forEach(a=>{try{stDo(a);done.push(stDesc(a))}catch(err){bad=true}});
  box.innerHTML=done.map(d=>"<div>\u2713 "+esc(d)+"</div>").join("")+(bad?"<div>"+L2("Sebagian gagal dijalankan.","Some actions failed.")+"</div>":"");
  buzz(15);
};

/* panduan */
const GD={
id:{t:"Panduan Starsave",ft:"Pertanyaan umum",prev:"Kembali",next:"Lanjut",done:"Selesai",
 tour:[["plus","Catat transaksi","Ketuk tombol + di bawah, isi jumlah, pilih kategori, lalu simpan. Geser transaksi ke kiri untuk menghapus."],
  ["pie","Atur budget","Buka Menu Utama lalu Budget. Pilih kategori dan batas per bulan. Barnya berubah warna saat mendekati batas."],
  ["target","Wujudkan goal","Buat goal dengan target dan tenggat, lalu catat setoran. Penanda 25%, 50%, 75%, dan 100% menyala saat tercapai."],
  ["bank","Pantau aset","Catat tabungan, investasi, dan emas. Perbarui nilainya kapan saja dan tautkan ke goal."],
  ["camera","Scan struk","Foto struk dengan kamera, periksa hasilnya, lalu simpan sebagai transaksi. Pembacaan otomatis hanya jalan di claude.ai."],
  ["chart","Lihat laporan","Buka Laporan untuk grafik arus uang dan kategori, lalu Ekspor ke PDF, Excel, atau CSV."]],
 faq:[["Di mana datanya disimpan?","Di browser perangkat ini, jadi tidak ikut pindah ke perangkat lain. Buat cadangan lewat Profil, Ekspor data."],
  ["Bagaimana memindahkan data ke perangkat lain?","Ekspor cadangan JSON di perangkat lama, lalu impor lewat Profil, Impor cadangan di perangkat baru."],
  ["Apa arti Kebutuhan, Keinginan, dan Tabungan?","Starsave memakai aturan 50/30/20: 50% pemasukan untuk kebutuhan (Makanan, Transportasi, Tagihan, Kesehatan), 30% untuk keinginan (Belanja, Hiburan, Lainnya), dan 20% untuk tabungan (setoran goal)."],
  ["Kenapa scan struk atau ekspor tidak jalan?","Dua fitur itu hanya tersedia saat halaman dibuka di claude.ai. Di luar itu, foto struk tetap bisa diambil dan diisi manual."],
  ["Bagaimana menyembunyikan saldo?","Ketuk ikon mata di kartu saldo, atau nyalakan Sembunyikan saldo di Profil."],
  ["Bisa pakai mode gelap?","Bisa. Ketuk ikon bulan di header, atau pilih Terang, Gelap, atau Otomatis di Profil."],
  ["Bagaimana mengganti bahasa?","Buka Profil lalu pilih Bahasa: Indonesia atau English."]]},
en:{t:"Starsave Guide",ft:"Common questions",prev:"Back",next:"Next",done:"Done",
 tour:[["plus","Log a transaction","Tap the + button below, enter the amount, pick a category, then save. Swipe a transaction left to delete it."],
  ["pie","Set a budget","Open Main Menu, then Budget. Pick a category and a monthly limit. The bar changes color as you near the limit."],
  ["target","Reach a goal","Create a goal with a target and deadline, then log deposits. The 25%, 50%, 75%, and 100% markers light up as you hit them."],
  ["bank","Track assets","Record savings, investments, and gold. Update their value anytime and link them to a goal."],
  ["camera","Scan receipts","Photograph a receipt with the camera, check the result, then save it as a transaction. Automatic reading only works in claude.ai."],
  ["chart","View reports","Open Reports for cash flow and category charts, then Export to PDF, Excel, or CSV."]],
 faq:[["Where is my data stored?","In this device’s browser, so it doesn’t move to other devices. Make a backup via Profile, Export data."],
  ["How do I move my data to another device?","Export a JSON backup on the old device, then import it via Profile, Import backup on the new one."],
  ["What do Needs, Wants, and Savings mean?","Starsave uses the 50/30/20 rule: 50% of income for needs (Food, Transport, Bills, Health), 30% for wants (Shopping, Entertainment, Other), and 20% for savings (goal deposits)."],
  ["Why don’t receipt scanning or export work?","Those two features are only available when the page is opened in claude.ai. Otherwise you can still take a receipt photo and fill it in manually."],
  ["How do I hide my balance?","Tap the eye icon on the balance card, or turn on Hide balance in Profile."],
  ["Is there a dark mode?","Yes. Tap the moon icon in the header, or choose Light, Dark, or Auto in Profile."],
  ["How do I change the language?","Open Profile and choose Language: Indonesia or English."]]}
};
let gdi=0;
const gdl=()=>GD[lang==="en"?"en":"id"];
function renderTour(){
  const g=gdl(),s=g.tour[gdi],last=gdi===g.tour.length-1;
  $("pn1").innerHTML=`<div class="tour"><div class="sic">${I(s[0])}</div><h4>${s[1]}</h4><p class="stx">${s[2]}</p><div class="dots">${g.tour.map((_,i)=>`<i class="${i===gdi?"on":""}"></i>`).join("")}</div><div class="tnav"><button class="gbtn" id="tprev"${gdi?"":" disabled"}>${g.prev}</button><button class="abtn" id="tnext">${last?g.done:g.next}</button></div></div>`;
}
function openGD(){
  const g=gdl();gdi=0;$("pnt").textContent=g.t;$("pnh").textContent=g.ft;
  $("pnf").innerHTML=g.faq.map(f=>`<details><summary>${f[0]}</summary><p>${f[1]}</p></details>`).join("");
  renderTour();openSheet($("pndlg"));
}
$("gd").onclick=openGD;
bindSheet($("pndlg"),$("pnx"));
$("pn1").onclick=e=>{
  const b=e.target.closest("button");if(!b||b.disabled)return;const n=gdl().tour.length;
  if(b.id==="tprev"&&gdi>0)gdi--;
  else if(b.id==="tnext"){if(gdi<n-1)gdi++;else{closeSheet($("pndlg"));return}}
  renderTour();buzz(8);
};

/* profil */
let curEmail="",tabNow="home";
function openSheet(d){d.classList.remove("closing");d.showModal()}
function bindSheet(d,b){b.onclick=()=>closeSheet(d);d.addEventListener("cancel",e=>{e.preventDefault();closeSheet(d)});d.addEventListener("click",e=>{if(e.target===d)closeSheet(d)})}
function shake(el,m){el.textContent=m;el.classList.remove("shake");void el.offsetWidth;el.classList.add("shake");buzz(30)}
function closeSide(){$("side").classList.add("hold")}
$("side").addEventListener("mouseleave",()=>$("side").classList.remove("hold"));
document.querySelectorAll(".side .lbl").forEach((l,i)=>l.style.setProperty("--i",i));
function syncSide(){document.querySelectorAll(".side [data-tab],#sscan,#add2").forEach(b=>{const l=b.querySelector(".lbl");if(l)b.title=l.textContent.trim()});$("sname").textContent=$("pname").textContent;$("smail").textContent=$("pmail").textContent;$("sav").textContent=$("pav").textContent}
function pfSync(){
  const on=(id,v)=>{$(id).classList.toggle("on",v);$(id).setAttribute("aria-checked",String(v))};
  on("swh",hideBal);on("swv",hap);$("thm").querySelectorAll("button").forEach(b=>b.classList.toggle("on",b.dataset.t===theme));
  $("lgs").querySelectorAll("button").forEach(b=>b.classList.toggle("on",b.dataset.l===lang));
}
function relang(){render(false);renderGoals();renderAssets();rpt();xinfo()}
$("lgs").onclick=e=>{const b=e.target.closest("button");if(!b)return;setLang(b.dataset.l);relang();pfSync();buzz(8)};
$("swh").onclick=()=>{hideBal=!hideBal;try{localStorage.setItem("starsave:hide",hideBal?"1":"")}catch(e){}render(false);renderAssets();pfSync()};
$("swv").onclick=()=>{hap=!hap;try{localStorage.setItem("starsave:hap",hap?"1":"0")}catch(e){}pfSync();if(hap)buzz(20)};
function askc(title,msg,ok,danger){
  return new Promise(res=>{
    const d=$("cfdlg");let done=false;
    const fin=v=>{if(done)return;done=true;closeSheet(d);res(v)};
    $("cft").textContent=title;$("cfm").textContent=msg;const y=$("cfy");y.textContent=ok;y.className="abtn"+(danger?" danger":"");
    y.onclick=()=>fin(true);$("cfn").onclick=()=>fin(false);d.oncancel=e=>{e.preventDefault();fin(false)};d.onclick=e=>{if(e.target===d)fin(false)};
    openSheet(d);
  });
}
bindSheet($("nmdlg"),$("nmc"));bindSheet($("pwdlg"),$("pwc"));
$("ename").onclick=()=>{$("nmi").value=$("pname").textContent;$("nme").textContent="";openSheet($("nmdlg"))};
$("nms").onclick=()=>{
  const n=$("nmi").value.trim();if(!n)return shake($("nme"),"Isi nama kamu.");
  const us=rd(U)||{};if(!us[curEmail])return;us[curEmail].name=n;wr(U,us);
  GREET="Halo, "+n;if(tabNow==="home")$("hello").textContent=GREET;
  $("pname").textContent=n;$("pav").textContent=n.charAt(0).toUpperCase();syncSide();closeSheet($("nmdlg"));toast("Nama diperbarui.");
};
$("chpw").onclick=()=>{["pw0","pw1","pw2"].forEach(i=>$(i).value="");$("pwe").textContent="";openSheet($("pwdlg"))};
$("pws").onclick=async()=>{
  const f=m=>shake($("pwe"),m),p0=$("pw0").value,p1=$("pw1").value,p2=$("pw2").value,us=rd(U)||{},u=us[curEmail];
  if(!u)return;if(p1.length<6)return f("Password baru minimal 6 karakter.");if(p1!==p2)return f("Konfirmasi password tidak sama.");
  try{
    if(u.hash!==await sha(u.salt+p0))return f("Password saat ini salah.");
    const salt=crypto.randomUUID();u.salt=salt;u.hash=await sha(salt+p1);wr(U,us);
  }catch(x){return f("Browser ini tidak mendukung fitur akun.")}
  closeSheet($("pwdlg"));toast("Password diperbarui.");
};
$("goexp").onclick=()=>showTab("export");
$("wipe").onclick=async()=>{
  if(!await askc("Hapus semua data?","Semua transaksi, budget, goals, dan aset di akun ini akan dihapus permanen. Ekspor dulu kalau perlu cadangan.","Hapus semua",true))return;
  txs=[];buds=[];goals=[];assets=[];persist();wr(BK,buds);wr(GK,goals);wr(AK,assets);
  render(false);renderGoals();renderAssets();toast("Semua data dihapus.");
};
$("delacc").onclick=async()=>{
  if(!await askc("Hapus akun?","Akun ini dan seluruh datanya di browser ini akan dihapus permanen.","Hapus akun",true))return;
  const us=rd(U)||{};delete us[curEmail];wr(U,us);
  try{["tx","bud","goal","asset"].forEach(k=>localStorage.removeItem("starsave:"+k+":"+curEmail));localStorage.removeItem(S);sessionStorage.removeItem(S)}catch(e){}
  txs=[];buds=[];goals=[];assets=[];show("landing");toast("Akun dihapus.");
};
$("goimp").onclick=()=>$("impf").click();
$("impf").onchange=async()=>{
  const f=$("impf").files[0];$("impf").value="";if(!f)return;
  let j;try{if(f.size>5e6)throw 0;j=JSON.parse(await f.text())}catch(e){return toast("File tidak bisa dibaca sebagai JSON cadangan.")}
  if(!j||j.app!=="Starsave"||!Array.isArray(j.transaksi))return toast("Ini bukan file cadangan Starsave.");
  const D=/^\d{4}-\d{2}-\d{2}$/,rid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
  const T=j.transaksi.filter(t=>t&&(t.type==="income"||t.type==="expense")&&Number(t.amount)>0&&D.test(t.date||"")&&typeof t.category==="string").map(t=>({id:String(t.id||rid()),type:t.type,amount:Math.round(Number(t.amount)),category:t.category.slice(0,40),date:t.date,note:String(t.note||"").slice(0,80)}));
  const B=(Array.isArray(j.budget)?j.budget:[]).filter(b=>b&&typeof b.category==="string"&&Number(b.limit)>0).map(b=>({id:String(b.id||rid()),category:b.category,limit:Math.round(Number(b.limit))}));
  const G=(Array.isArray(j.goals)?j.goals:[]).filter(g=>g&&g.name&&Number(g.target)>0&&(!g.deadline||D.test(g.deadline))).map(g=>({id:String(g.id||rid()),name:String(g.name).slice(0,40),icon:GI.includes(g.icon)?g.icon:"target",target:Math.round(Number(g.target)),deadline:g.deadline||"",dep:(Array.isArray(g.dep)?g.dep:[]).filter(d=>d&&Number(d.a)>0&&D.test(d.d||"")).map(d=>({id:String(d.id||rid()),d:d.d,a:Math.round(Number(d.a))}))}));
  const A=(Array.isArray(j.aset)?j.aset:[]).filter(a=>a&&a.name&&Number(a.value)>=0).map(a=>({id:String(a.id||rid()),name:String(a.name).slice(0,40),type:AT.some(t=>t[0]===a.type)?a.type:"Lainnya",value:Math.round(Number(a.value)),goal:a.goal||null,hist:(Array.isArray(a.hist)?a.hist:[]).filter(h=>h&&D.test(h.d||"")&&Number(h.v)>=0).map(h=>({d:h.d,v:Math.round(Number(h.v))}))}));
  if(!await askc("Impor cadangan?","Data saat ini diganti dengan isi file: "+T.length+" transaksi, "+B.length+" budget, "+G.length+" goals, "+A.length+" aset.","Impor",true))return;
  txs=T;buds=B;goals=G;assets=A;persist();wr(BK,buds);wr(GK,goals);wr(AK,assets);
  render(true);renderGoals();renderAssets();toast("Cadangan diimpor.");
};

/* ekspor */
let xN=1,dl=null,dlTried=false;
const kk=d=>d.getFullYear()+"-"+pad(d.getMonth()+1);
function xks(){const a=[];for(let i=xN-1;i>=0;i--)a.push(kk(new Date(cur.getFullYear(),cur.getMonth()-i,1)));return a}
function xrange(){if(!xN)return txs;const ks=xks();return txs.filter(t=>ks.includes(t.date.slice(0,7)))}
function xtag(){if(!xN)return"semua";const k=xks();return k.length>1?k[0]+"_"+k[k.length-1]:k[0]}
function xinfo(){
  const mon=cur.toLocaleDateString(LOC(),{month:"long",year:"numeric"});
  $("xinfo").textContent=xrange().length+" transaksi · "+(xN===0?"Semua periode":xN===1?mon:xN+" bulan sampai "+mon);
}
async function dls(){
  if(dlTried)return dl;dlTried=true;
  try{dl=window.claude?await claude.use("downloads"):null}catch(e){dl=null}
  if(!dl&&window.STARSAVE_STANDALONE)dl={save:async({filename,data})=>{
    const b=data instanceof Blob?data:new Blob([data],{type:"text/plain;charset=utf-8"}),u=URL.createObjectURL(b),a=document.createElement("a");
    a.href=u;a.download=filename;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000);return {status:"saved"};
  }};
  return dl;
}
function xrows(){
  return [...xrange()].sort((a,b)=>a.date.localeCompare(b.date)).map(t=>{const n=t.note||"";return {Tanggal:t.date,Tipe:t.type==="income"?"Pemasukan":"Pengeluaran",Kategori:t.category,Jumlah:t.amount,Catatan:/^[=+\-@]/.test(n)?"'"+n:n}});
}
const XH=["Tanggal","Tipe","Kategori","Jumlah","Catatan"];
const csvq=v=>{const s=String(v);return /[",\r\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s};
const xcsv=()=>"\uFEFF"+[XH.join(","),...xrows().map(r=>XH.map(h=>csvq(r[h])).join(","))].join("\r\n");
const loadX=()=>new Promise((res,rej)=>{if(window.XLSX)return res();const s=document.createElement("script");s.src="https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js";s.onload=res;s.onerror=()=>rej(new Error("xlsx"));document.head.appendChild(s)});
async function xxlsx(){
  await loadX();
  const mk=(rows,H)=>rows.length?XLSX.utils.json_to_sheet(rows,{header:H}):XLSX.utils.aoa_to_sheet([H]);
  const wb=XLSX.utils.book_new(),add=(r,H,n)=>XLSX.utils.book_append_sheet(wb,mk(r,H),n);
  add(xrows(),XH,"Transaksi");
  add(buds.map(b=>({Kategori:b.category,"Batas per bulan":b.limit})),["Kategori","Batas per bulan"],"Budget");
  add(goals.map(g=>{const s=gSaved(g);return {Goal:g.name,Target:g.target,Terkumpul:s,"Progres (%)":Math.round(s/g.target*100),Tenggat:g.deadline,Setoran:(g.dep||[]).length}}),["Goal","Target","Terkumpul","Progres (%)","Tenggat","Setoran"],"Goals");
  add(assets.map(a=>({Aset:a.name,Jenis:a.type,Nilai:a.value,"Terakhir diperbarui":(a.hist&&a.hist.length)?a.hist[a.hist.length-1].d:""})),["Aset","Jenis","Nilai","Terakhir diperbarui"],"Aset");
  return new Blob([XLSX.write(wb,{type:"array",bookType:"xlsx"})]);
}
const loadS=(src,ok)=>new Promise((res,rej)=>{if(ok())return res();const s=document.createElement("script");s.src=src;s.onload=res;s.onerror=()=>rej(new Error("load"));document.head.appendChild(s)});
async function xpdf(){
  await loadS("https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js",()=>window.jspdf);
  const {jsPDF}=window.jspdf,doc=new jsPDF({unit:"pt",format:"a4"}),W=595,H=842,M=40,R=W-M;
  const T=s=>String(s).replace(/[^\x20-\x7E\u00A0-\u00FF]/g,"?");
  const rows=[...xrange()].sort((a,b)=>a.date.localeCompare(b.date)||a.id.localeCompare(b.id));
  const ex=rows.filter(t=>t.type==="expense"),inc=rows.filter(t=>t.type==="income").reduce((s,t)=>s+t.amount,0),exp=ex.reduce((s,t)=>s+t.amount,0),net=inc-exp;
  const mon=cur.toLocaleDateString(LOC(),{month:"long",year:"numeric"}),per=xN===0?"Semua periode":xN===1?mon:xN+" bulan sampai "+mon;
  const gd=d=>new Date(d+"T00:00:00").toLocaleDateString(LOC(),{day:"2-digit",month:"short",year:"numeric"});
  let y=0;
  const ensure=h=>{if(y+h>H-56){doc.addPage();y=M;return true}return false};
  const text=(s,x,o)=>doc.text(T(s),x,y,o);
  doc.setFillColor(4,13,60);doc.rect(0,0,W,76,"F");
  doc.setTextColor(255);doc.setFont("helvetica","bold");doc.setFontSize(22);y=46;text("Starsave",M);
  doc.setFont("helvetica","normal");doc.setFontSize(10);y=36;text("Laporan keuangan",R,{align:"right"});y=52;text(per,R,{align:"right"});
  y=100;
  const bw=(W-2*M-30)/4,items=[["Pemasukan",rp(inc)],["Pengeluaran",rp(exp)],[net<0?"Defisit":"Surplus",(net<0?"-":"")+rp(Math.abs(net))],["Tingkat tabungan",inc>0?Math.round(net/inc*100)+"%":"-"]];
  items.forEach((it,i)=>{const x=M+i*(bw+10);doc.setFillColor(241,242,249);doc.roundedRect(x,y,bw,52,8,8,"F");doc.setTextColor(120,122,140);doc.setFont("helvetica","normal");doc.setFontSize(8);doc.text(T(it[0]),x+10,y+18);doc.setTextColor(10,12,40);doc.setFont("helvetica","bold");doc.setFontSize(11);doc.text(T(it[1]),x+10,y+38)});
  y+=52+30;
  const h2=s=>{ensure(44);doc.setTextColor(4,13,60);doc.setFont("helvetica","bold");doc.setFontSize(12);text(s,M);y+=18};
  const by={};ex.forEach(t=>by[t.category]=(by[t.category]||0)+t.amount);
  const cats=Object.entries(by).sort((a,b)=>b[1]-a[1]);
  if(cats.length){
    h2("Pengeluaran per kategori");doc.setFontSize(9.5);
    cats.forEach(([n,v])=>{ensure(22);const p=v/exp;doc.setFont("helvetica","normal");doc.setFontSize(9.5);doc.setTextColor(40,42,60);text(n,M);doc.setFillColor(231,234,251);doc.roundedRect(M+120,y-8,220,8,4,4,"F");doc.setFillColor(43,63,184);doc.roundedRect(M+120,y-8,Math.max(8,220*p),8,4,4,"F");text(Math.round(p*100)+"%",M+350);text(rp(v),R,{align:"right"});y+=20});
    y+=12;
  }
  const thead=()=>{doc.setFillColor(4,13,60);doc.rect(M,y-13,R-M,21,"F");doc.setTextColor(255);doc.setFont("helvetica","bold");doc.setFontSize(9);text("Tanggal",M+8);text("Tipe",M+92);text("Kategori",M+170);text("Catatan",M+262);text("Jumlah",R-8,{align:"right"});y+=21};
  h2("Transaksi ("+rows.length+")");
  if(!rows.length){doc.setFont("helvetica","normal");doc.setFontSize(10);doc.setTextColor(120,122,140);text("Belum ada transaksi di periode ini.",M)}
  else{
    thead();
    rows.forEach((t,i)=>{
      if(ensure(22))thead();
      if(i%2===0){doc.setFillColor(246,247,251);doc.rect(M,y-12,R-M,19,"F")}
      doc.setFont("helvetica","normal");doc.setFontSize(9);doc.setTextColor(40,42,60);
      text(gd(t.date),M+8);text(t.type==="income"?"Pemasukan":"Pengeluaran",M+92);text(t.category,M+170);
      text(doc.splitTextToSize(T(t.note||"-"),150)[0],M+262);
      const pos=t.type==="income";doc.setFont("helvetica","bold");pos?doc.setTextColor(36,138,61):doc.setTextColor(215,0,21);
      text((pos?"+":"-")+rp(t.amount),R-8,{align:"right"});y+=19;
    });
  }
  const n=doc.getNumberOfPages();
  for(let i=1;i<=n;i++){doc.setPage(i);doc.setFont("helvetica","normal");doc.setFontSize(8);doc.setTextColor(140,142,160);doc.text("Dibuat "+gd(today())+" dengan Starsave",M,H-28);doc.text("Halaman "+i+" dari "+n,R,H-28,{align:"right"})}
  return doc.output("blob");
}
async function xsave(f){
  const d=await dls();
  if(!d)return toast("Ekspor file hanya tersedia saat halaman dibuka di claude.ai.");
  let name,data;
  try{
    if(f==="pdf"){name="starsave-laporan-"+xtag()+".pdf";data=await xpdf()}
    else if(f==="xlsx"){name="starsave-"+xtag()+".xlsx";data=await xxlsx()}
    else if(f==="csv"){name="starsave-transaksi-"+xtag()+".csv";data=xcsv()}
    else{name="starsave-cadangan-"+today()+".json";data=JSON.stringify({app:"Starsave",versi:1,diekspor:new Date().toISOString(),transaksi:txs,budget:buds,goals,aset:assets},null,2)}
  }catch(e){return toast(f==="xlsx"?"Modul Excel gagal dimuat. Coba CSV.":f==="pdf"?"Modul PDF gagal dimuat. Coba CSV atau Excel.":"Gagal menyiapkan file. Coba format lain.")}
  try{await d.save({filename:name,data});toast("File diekspor: "+name)}
  catch(e){const c=e&&e.code;if(c==="declined")return;toast(c==="rate_limited"?"Tunggu sebentar, lalu coba lagi.":c==="too_large"?"File terlalu besar untuk diekspor.":"Ekspor file tidak tersedia di tampilan ini.")}
}
$("xg").onclick=e=>{const b=e.target.closest("button");if(!b)return;xN=+b.dataset.n;$("xg").style.setProperty("--k",[1,3,12,0].indexOf(xN));xinfo();buzz(8)};
$("xl").onclick=async e=>{const b=e.target.closest(".xr");if(!b)return;b.classList.add("busy");try{await xsave(b.dataset.f)}finally{b.classList.remove("busy")}};

/* laporan */
let rpN=1;
function rpt(){
  const key=d=>d.getFullYear()+"-"+pad(d.getMonth()+1),mn=d=>d.toLocaleDateString(LOC(),{month:"short"});
  const ms=[];for(let i=rpN-1;i>=0;i--)ms.push(new Date(cur.getFullYear(),cur.getMonth()-i,1));
  const ks=ms.map(key),inR=txs.filter(t=>ks.includes(t.date.slice(0,7)));
  const exps=inR.filter(t=>t.type==="expense"),inc=inR.filter(t=>t.type==="income").reduce((s,t)=>s+t.amount,0),exp=exps.reduce((s,t)=>s+t.amount,0),net=inc-exp;
  const rate=inc>0?Math.round(net/inc*100):null;
  const pk=[];for(let i=rpN*2-1;i>=rpN;i--)pk.push(key(new Date(cur.getFullYear(),cur.getMonth()-i,1)));
  const pexp=txs.filter(t=>t.type==="expense"&&pk.includes(t.date.slice(0,7))).reduce((s,t)=>s+t.amount,0);
  const dp=pexp>0?Math.round((exp-pexp)/pexp*100):null;
  const last=ms[ms.length-1],label=rpN===1?cur.toLocaleDateString(LOC(),{month:"long",year:"numeric"}):mn(ms[0])+" "+ms[0].getFullYear()+" – "+mn(last)+" "+last.getFullYear();
  let bars;
  if(rpN===1){bars=[1,2,3,4,5].map(i=>({l:"Mgg "+i,inc:0,exp:0}));inR.forEach(t=>{const b=bars[Math.min(4,Math.floor((+t.date.slice(8,10)-1)/7))];if(t.type==="income")b.inc+=t.amount;else b.exp+=t.amount})}
  else{bars=ms.map(d=>({l:mn(d),inc:0,exp:0,k:key(d)}));inR.forEach(t=>{const b=bars.find(x=>x.k===t.date.slice(0,7));if(t.type==="income")b.inc+=t.amount;else b.exp+=t.amount})}
  const mx=Math.max(1,...bars.map(b=>Math.max(b.inc,b.exp))),h=v=>v>0?Math.max(3,Math.round(v/mx*100)):0;
  const by={};exps.forEach(t=>by[t.category]=(by[t.category]||0)+t.amount);
  const cats=Object.entries(by).sort((a,b)=>b[1]-a[1]),top=[...exps].sort((a,b)=>b.amount-a.amount).slice(0,5);
  const ins=[];
  if(cats.length)ins.push("Kategori terbesar: "+cats[0][0]+" ("+Math.round(cats[0][1]/exp*100)+"% dari pengeluaran).");
  if(dp!==null)ins.push("Pengeluaran "+(dp>0?"naik ":dp<0?"turun ":"sama, ")+(dp?Math.abs(dp)+"% ":"")+"dibanding "+(rpN===1?"bulan lalu":rpN+" bulan sebelumnya")+".");
  if(rpN>1&&exp>0){const w=bars.reduce((a,b)=>b.exp>a.exp?b:a);ins.push("Bulan paling boros: "+w.l+" ("+rp(w.exp)+").")}
  if(rate!==null)ins.push(net<0?"Pengeluaran melebihi pemasukan di periode ini.":"Kamu menyisihkan "+rate+"% dari pemasukan.");
  $("rpb").innerHTML=!inR.length?'<div class="card"><div class="empty"><i>'+I("chart")+'</i>Belum ada transaksi di periode ini.</div></div>':
  `<p class="rper">${label}</p>
  <div class="rk"><div><small>Pemasukan</small><b class="up">${rp(inc)}</b></div><div><small>Pengeluaran</small><b>${rp(exp)}</b>${dp!==null?`<em>${dp>0?"▲":"▼"} ${Math.abs(dp)}% vs periode lalu</em>`:""}</div><div><small>${net<0?"Defisit":"Surplus"}</small><b class="${net<0?"dn":"up"}">${net<0?"−":""}${rp(Math.abs(net))}</b></div><div><small>Tingkat tabungan</small><b>${rate===null?"-":rate+"%"}</b>${rpN>1&&exp>0?`<em>Rata-rata keluar ${rp(Math.round(exp/rpN))}/bln</em>`:""}</div></div>
  <div class="rcard"><h3>${rpN===1?"Arus uang per minggu":"Arus uang per bulan"}</h3><div class="ch2">${bars.map(b=>`<div class="cb3" data-t="${b.l}: Masuk ${rp(b.inc)} · Keluar ${rp(b.exp)}"><div class="cbs"><i data-h="${h(b.inc)}" style="background:#c26bdb"></i><i data-h="${h(b.exp)}" style="background:#040d3c"></i></div><small>${b.l}</small></div>`).join("")}</div><div class="lgd"><span><b style="background:#c26bdb"></b>Pemasukan</span><span><b style="background:#040d3c"></b>Pengeluaran</span></div></div>
  ${cats.length?`<div class="rcard"><h3>Pengeluaran per kategori</h3>${cats.map(([n,v])=>{const m=meta("expense",n);return `<div class="cat"><div class="t"><span class="ico" style="background:${m[2]}26;color:${m[2]}">${IA(m[1])}</span><span>${esc(n)} · ${Math.round(v/exp*100)}%</span><span>${rp(v)}</span></div><div class="bar"><i data-w="${Math.round(v/exp*100)}" style="background:${m[2]}"></i></div></div>`}).join("")}</div>`:""}
  ${top.length?`<div class="rcard"><h3>Pengeluaran terbesar</h3>${top.map(t=>{const m=meta("expense",t.category),d=new Date(t.date+"T00:00:00").toLocaleDateString(LOC(),{day:"numeric",month:"short"});return `<div class="rc"><span class="ico" style="background:${m[2]}26;color:${m[2]}">${IA(m[1])}</span><div class="rci"><b>${esc(t.category)}</b><small>${d}${t.note?" · "+esc(t.note):""}</small></div><b>−${rp(t.amount)}</b></div>`}).join("")}</div>`:""}
  ${ins.length?`<div class="rcard"><h3>Catatan singkat</h3>${ins.map(x=>`<div class="ins">${I("check")}<span>${x}</span></div>`).join("")}</div>`:""}`;
  requestAnimationFrame(()=>requestAnimationFrame(()=>{document.querySelectorAll("#rpb .cbs i").forEach(i=>i.style.height=i.dataset.h+"%");document.querySelectorAll("#rpb .bar i").forEach(i=>i.style.width=i.dataset.w+"%")}));
}
$("rg").onclick=e=>{const b=e.target.closest("button");if(!b)return;rpN=+b.dataset.n;$("rg").style.setProperty("--k",[1,3,6,12].indexOf(rpN));rpt();buzz(8)};
$("rpb").onclick=e=>{const c=e.target.closest(".cb3");if(c)toast(c.dataset.t)};

/* aset */
let assets=[],AK="starsave:asset:guest",acur=null,atp="Bank";
const AT=[["Bank","bank","#b266d9"],["Dompet","wallet","#14b8a6"],["Investasi","chart","#30d158"],["Emas","gold","#ff9f0a"],["Properti","home","#bf5af2"],["Kendaraan","car","#8b5cf6"],["Lainnya","box","#8e8e93"]];
const aMeta=n=>AT.find(t=>t[0]===n)||AT[AT.length-1];
const aSave=()=>wr(AK,assets);
function renderAssets(){
  const tot=assets.reduce((s,a)=>s+a.value,0);
  $("atot").textContent=hideBal?"Rp ••••••":rp(tot);$("eye2").innerHTML=I(hideBal?"eyeoff":"eye");
  $("acnt").textContent=assets.length?assets.length+" aset tercatat":"Belum ada aset";
  const by={};assets.forEach(a=>by[a.type]=(by[a.type]||0)+a.value);
  const ents=Object.entries(by).filter(e=>e[1]>0).sort((a,b)=>b[1]-a[1]);
  $("aalloc").hidden=!ents.length;
  $("aalloc").innerHTML=ents.map(([t,v])=>`<i style="flex:${v};background:${aMeta(t)[2]}"></i>`).join("");
  $("aleg").innerHTML=ents.map(([t,v])=>`<span><b style="background:${aMeta(t)[2]}"></b>${t} ${Math.round(v/tot*100)}%</span>`).join("");
  const L=[...assets].sort((a,b)=>b.value-a.value);
  $("al").innerHTML=L.length?'<div class="card" style="margin-top:14px">'+L.map(a=>{
    const m=aMeta(a.type),h=a.hist||[],dl=h.length>1?a.value-h[h.length-2].v:0,lk=a.goal&&goals.some(g=>g.id===a.goal);
    return `<div class="ar" data-id="${a.id}"><span class="ico" style="background:${m[2]}26;color:${m[2]}">${IA(m[1])}</span><div class="ari"><b>${esc(a.name)}</b><small>${a.type}${lk?" · tertaut ke goal":""}</small></div><div class="arv"><b>${rp(a.value)}</b>${dl?`<small class="${dl>0?"up":"dn"}">${dl>0?"+":"−"}${rp(Math.abs(dl))}</small>`:""}</div></div>`}).join("")+'</div>'
  :'<div class="card" style="margin-top:14px"><div class="empty"><i>'+I("bank")+'</i>Belum ada aset.<br>Ketuk + untuk mencatat tabungan, investasi, emas, dan lainnya.</div></div>';
}
$("eye2").onclick=()=>{hideBal=!hideBal;try{localStorage.setItem("starsave:hide",hideBal?"1":"")}catch(e){}render(false);renderAssets()};
function achips(){$("achips").innerHTML=AT.map(t=>`<button class="chip${atp===t[0]?" on":""}" data-t="${t[0]}"><span style="color:${t[2]}">${IA(t[1])}</span>${t[0]}</button>`).join("")}
$("aast").onclick=()=>{atp="Bank";achips();$("anm2").value="";$("avl").value="";$("aerr2").textContent="";$("astdlg").classList.remove("closing");$("astdlg").showModal();setTimeout(()=>$("anm2").focus({preventScroll:true}),350)};
$("achips").onclick=e=>{const b=e.target.closest(".chip");if(b){atp=b.dataset.t;achips();buzz(8)}};
$("acancel").onclick=()=>closeSheet($("astdlg"));
$("astdlg").addEventListener("cancel",e=>{e.preventDefault();closeSheet($("astdlg"))});
$("astdlg").addEventListener("click",e=>{if(e.target===$("astdlg"))closeSheet($("astdlg"))});
$("asave").onclick=()=>{
  const name=$("anm2").value.trim(),raw=$("avl").value,v=Math.round(Number(raw)),er=$("aerr2");
  const f=m=>{er.textContent=m;er.classList.remove("shake");void er.offsetWidth;er.classList.add("shake");buzz(30)};
  if(!name)return f("Isi nama aset.");if(raw===""||!(v>=0))return f("Isi nilai aset.");
  assets.push({id:Date.now().toString(36),name,type:atp,value:v,goal:null,hist:[{d:today(),v}]});
  aSave();buzz(15);closeSheet($("astdlg"));renderAssets();
};
function renderAD(){
  const a=assets.find(x=>x.id===acur);if(!a)return;
  const h=[...(a.hist||[])].reverse();
  $("adn").textContent=a.name;
  $("adb").innerHTML=`<div class="dsum"><b>${rp(a.value)}</b><small>${a.type}</small></div>
  <div class="grp"><div class="fr"><span>Nilai baru (Rp)</span><input id="anv" type="number" inputmode="numeric" min="0" placeholder="0"></div></div>
  <button class="abtn" id="anb">Perbarui Nilai</button><div class="aerr" id="aner"></div>
  <h2 style="margin:12px 4px 6px">Tautkan ke goal</h2>
  <div class="chips" style="flex-wrap:wrap;overflow:visible">${goals.length?[["","Tidak ditautkan"],...goals.map(g=>[g.id,g.name])].map(([id,n])=>`<button class="chip${(a.goal||"")===id?" on":""}" data-g="${id}">${esc(n)}</button>`).join(""):'<small style="color:var(--sec);padding:0 4px">Belum ada goal. Buat dulu di menu Goals.</small>'}</div>
  <h2 style="margin:12px 4px 6px">Riwayat nilai</h2>
  <div class="grp">${h.map((e,i)=>{const p=h[i+1],d=p?e.v-p.v:0;return `<div class="dep" style="padding:10px 16px"><span>${gDate(e.d)}</span><b>${rp(e.v)}</b>${d?`<small class="${d>0?"up":"dn"}" style="margin-left:8px">${d>0?"+":"−"}${rp(Math.abs(d))}</small>`:""}</div>`}).join("")}</div>
  <button class="dbtn" id="adel" style="margin-top:4px">Hapus Aset</button>`;
}
$("al").onclick=e=>{const r=e.target.closest(".ar");if(!r)return;acur=r.dataset.id;renderAD();$("astdet").classList.remove("closing");$("astdet").showModal()};
$("aclose2").onclick=()=>closeSheet($("astdet"));
$("astdet").addEventListener("cancel",e=>{e.preventDefault();closeSheet($("astdet"))});
$("astdet").addEventListener("click",e=>{if(e.target===$("astdet"))closeSheet($("astdet"))});
$("adb").onclick=e=>{
  const a=assets.find(x=>x.id===acur);if(!a)return;
  if(e.target.closest("#anb")){
    const raw=$("anv").value,v=Math.round(Number(raw)),er=$("aner");
    if(raw===""||!(v>=0)){er.textContent="Isi nilai baru.";er.classList.remove("shake");void er.offsetWidth;er.classList.add("shake");buzz(30);return}
    a.hist=a.hist||[];a.hist.push({d:today(),v});a.value=v;aSave();buzz(15);renderAD();renderAssets();toast("Nilai aset diperbarui.");return;
  }
  const c=e.target.closest(".chip[data-g]");
  if(c){a.goal=c.dataset.g||null;aSave();buzz(8);renderAD();renderAssets();return}
  const x=e.target.closest("#adel");
  if(x)arm(x,()=>{assets=assets.filter(y=>y.id!==acur);aSave();buzz(20);closeSheet($("astdet"));renderAssets()},"Yakin hapus aset? Ketuk lagi");
};

/* scanner struk */
let sStream=null,sCtl=null,sCat=null;
const SP=["intro","live","busy","res","err"];
function sState(s,msg){SP.forEach(k=>$("sp-"+k).hidden=k!==s);if(s==="intro")$("sinfo").textContent=msg||"";if(s==="err")$("serr").textContent=msg||""}
function stopCam(){if(sStream){sStream.getTracks().forEach(t=>t.stop());sStream=null}$("cam").srcObject=null}
function openScan(){
  sState("intro");$("sdlg").classList.remove("closing");$("sdlg").showModal();
  try{navigator.permissions.query({name:"camera"}).then(p=>{if(p.state==="denied")$("sinfo").textContent="Izin kamera sedang diblokir untuk situs ini. Aktifkan di pengaturan situs browser, atau pakai tombol di bawah."}).catch(()=>{})}catch(e){}
}
function closeScan(){if(sCtl)sCtl.abort();stopCam();closeSheet($("sdlg"))}
$("sclose").onclick=closeScan;
$("sdlg").addEventListener("cancel",e=>{e.preventDefault();closeScan()});
$("scamBtn").onclick=async()=>{
  if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia)return sState("intro","Kamera tidak tersedia di sini. Pakai tombol di bawah untuk ambil foto atau pilih dari galeri.");
  try{
    sStream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:"environment"},width:{ideal:1920},height:{ideal:1440}},audio:false});
    $("cam").srcObject=sStream;await $("cam").play();sState("live");
  }catch(e){
    stopCam();
    sState("intro",e&&(e.name==="NotAllowedError"||e.name==="PermissionDeniedError")?"Izin kamera ditolak. Aktifkan lewat pengaturan situs di browser (ikon gembok di address bar, lalu Kamera, lalu Izinkan), atau pakai tombol di bawah.":"Kamera tidak bisa dibuka. Pakai tombol di bawah untuk ambil foto atau pilih dari galeri.");
  }
};
$("scap").onclick=()=>$("sfc").click();$("sgal1").onclick=()=>$("sfg").click();$("sgal").onclick=()=>{stopCam();$("sfg").click()};
[$("sfc"),$("sfg")].forEach(i=>i.onchange=()=>{const f=i.files[0];i.value="";if(f){stopCam();analyze(f)}});
$("sshot").onclick=()=>{
  const v=$("cam"),w=v.videoWidth,h=v.videoHeight;if(!w)return;
  const k=Math.min(1,1600/Math.max(w,h)),c=document.createElement("canvas");c.width=Math.round(w*k);c.height=Math.round(h*k);
  c.getContext("2d").drawImage(v,0,0,c.width,c.height);buzz(15);
  c.toBlob(b=>{stopCam();if(b)analyze(b)},"image/jpeg",.88);
};
const SPROMPT=()=>`Ini foto struk belanja (kemungkinan dari Indonesia). Baca dan balas HANYA dengan satu objek JSON tanpa teks lain, bentuknya:
{"merchant":"nama toko","date":"YYYY-MM-DD atau null","total":123000,"category":"salah satu dari: ${CATS.expense.map(c=>c[0]).join(", ")}","items":[{"name":"...","qty":1,"price":10000}],"confidence":"tinggi, sedang, atau rendah"}
Aturan: total adalah jumlah akhir yang dibayar (bukan subtotal sebelum pajak atau diskon, bukan uang tunai atau kembalian), berupa bilangan bulat Rupiah tanpa titik atau koma. Hari ini ${today()}; jika tahun tidak tertulis, pakai tahun berjalan. Jika ada bagian yang tidak terbaca, isi null (total 0). Jika foto bukan struk, balas {"error":"bukan_struk"}.`;
async function analyze(blob){
  const url=URL.createObjectURL(blob);$("sprev").src=url;$("rimg").src=url;
  sState("busy");$("sbt").textContent="Membaca struk…";
  let sm=null,ok=false;
  try{sm=window.claude?await claude.use("sample"):null}catch(e){}
  if(sm){try{ok=!!(await sm.limits()).images}catch(e){}}
  if(!ok)return fillRes(null,"Pembacaan otomatis belum tersedia di sini. Isi detail dari foto struk secara manual.");
  sCtl=new AbortController();
  try{
    const d=await sm.json(SPROMPT(),{images:blob,signal:sCtl.signal,modelTier:"default"});
    if(!d||d.error)sState("err","Foto ini tidak terbaca sebagai struk. Coba foto ulang dengan cahaya yang cukup.");else fillRes(d);
  }catch(e){
    const c=e&&e.code;
    if(c==="cancelled")return;
    if(c==="not_granted"||c==="sampling_disabled"||c==="images_unavailable"||c==="capability_disabled")fillRes(null,"Pembacaan otomatis tidak diizinkan atau tidak tersedia. Isi detail dari foto struk secara manual.");
    else sState("err",c==="rate_limited"?"Terlalu banyak permintaan. Coba lagi sebentar lagi.":c==="image_rejected"?"Foto tidak bisa dibaca. Coba foto lain.":c==="invalid_json"?"Hasil bacaan tidak terbaca rapi. Coba foto ulang atau isi manual.":"Terjadi gangguan saat membaca struk. Coba lagi atau isi manual.");
  }finally{sCtl=null}
}
function schips(){$("rch").innerHTML=CATS.expense.map(c=>`<button class="chip${sCat===c[0]?" on":""}" data-c="${c[0]}"><span style="color:${c[2]}">${IA(c[1])}</span>${c[0]}</button>`).join("")}
function fillRes(d,note){
  d=d||{};sCat=CATS.expense.some(c=>c[0]===d.category)?d.category:null;
  $("rnm").value=d.merchant?String(d.merchant).slice(0,60):"";
  $("rdt").value=/^\d{4}-\d{2}-\d{2}$/.test(d.date||"")?d.date:today();
  $("rtt").value=Number(d.total)>0?Math.round(Number(d.total)):"";
  const its=Array.isArray(d.items)?d.items.slice(0,40):[];
  $("rit").innerHTML=its.map(i=>`<div class="dep" style="padding:6px 0"><span>${esc((i&&i.name)||"-")}${i&&i.qty>1?" ×"+esc(i.qty):""}</span><b>${rp(Number(i&&i.price)||0)}</b></div>`).join("");
  $("ritems").hidden=!its.length;$("ritems").querySelector("summary").textContent="Rincian item ("+its.length+")";
  $("rconf").textContent=note||(d.confidence?"Keyakinan bacaan: "+d.confidence+". Periksa lagi sebelum menyimpan.":"Periksa lagi sebelum menyimpan.");
  $("rer").textContent="";schips();sState("res");
}
$("rch").onclick=e=>{const b=e.target.closest(".chip");if(b){sCat=b.dataset.c;schips();buzz(8)}};
$("rsave").onclick=()=>{
  const amount=Math.round(Number($("rtt").value)),er=$("rer");
  const f=m=>{er.textContent=m;er.classList.remove("shake");void er.offsetWidth;er.classList.add("shake");buzz(30)};
  if(!(amount>0))return f("Isi total lebih dari 0.");if(!sCat)return f("Pilih kategori.");if(!$("rdt").value)return f("Pilih tanggal.");
  txs.push({id:Date.now().toString(36)+Math.random().toString(36).slice(2,6),type:"expense",amount,category:sCat,date:$("rdt").value,note:$("rnm").value.trim()});
  persist();const [y,m]=$("rdt").value.split("-").map(Number);cur=new Date(y,m-1,1);buzz(15);closeScan();render(true);toast("Struk tersimpan sebagai transaksi.");
};
$("rretake").onclick=()=>sState("intro");$("sretry").onclick=()=>sState("intro");$("smanual").onclick=()=>fillRes(null,"Isi detail struk secara manual.");
$("sabort").onclick=()=>{if(sCtl)sCtl.abort();sState("intro")};

/* goals & milestones */
let GREET="",goals=[],GK="starsave:goal:guest",gicon="target",gcur=null;
const GI=["home","plane","car","book","heart","gift","phone","bank"],MS=[25,50,75,100];
const gSaved=g=>(g.dep||[]).reduce((s,d)=>s+d.a,0)+assets.filter(a=>a.goal===g.id).reduce((s,a)=>s+a.value,0);
const gDate=d=>!d?"Tanpa tenggat":new Date(d+"T00:00:00").toLocaleDateString(LOC(),{day:"numeric",month:"short",year:"numeric"});
const today=()=>now.getFullYear()+"-"+pad(now.getMonth()+1)+"-"+pad(now.getDate());
function arm(d,fn,label){
  if(d.classList.contains("arm")){fn();return}
  const h=d.innerHTML;d.classList.add("arm");d.textContent=label||"Hapus?";
  setTimeout(()=>{if(d.isConnected){d.classList.remove("arm");d.innerHTML=h}},3000);
}
function renderGoals(){
  const L=[...goals].sort((a,b)=>(a.deadline||"9999").localeCompare(b.deadline||"9999"));
  $("gl").innerHTML=L.length?L.map((g,i)=>{
    const sv=gSaved(g),r=sv/g.target*100,pct=Math.min(100,Math.round(r)),n=(g.dep||[]).length,ln=assets.filter(a=>a.goal===g.id).length;
    return `<div class="gc" data-id="${g.id}" style="animation-delay:${Math.min(i,6)*60}ms"><span class="gi">${IA(g.icon)}</span><b class="gn">${esc(g.name)}</b><small class="gd">${I("cal")}${gDate(g.deadline)}</small><div class="gcm"><div class="gring" style="--p:${pct}"><span>${pct}%</span></div><div class="gam"><b>${rp(sv)}</b><small>dari ${rp(g.target)}</small></div></div><div class="gms">${MS.map(m=>`<i class="${r>=m?"on":""}">${r>=m?I("check"):""}${m}%</i>`).join("")}</div><div class="gft">${I("chart")}${[n?n+" setoran":"",ln?ln+" aset tertaut":""].filter(Boolean).join(" · ")||"Belum ada setoran"}</div></div>`}).join("")
  :'<div class="card"><div class="empty"><i>'+I("target")+'</i>Belum ada goal.<br>Ketuk + untuk membuat mimpi pertamamu.</div></div>';
}
function gpick(){$("gpick").innerHTML=GI.map(k=>`<button data-k="${k}" class="${gicon===k?"on":""}" aria-label="${k}">${IA(k)}</button>`).join("")}
$("agoal").onclick=()=>{
  gicon="target";gpick();$("gnm").value="";$("gtg").value="";$("gerr").textContent="";
  $("gdl").value="";
  $("gdlg").classList.remove("closing");$("gdlg").showModal();setTimeout(()=>$("gnm").focus({preventScroll:true}),350);
};
$("gpick").onclick=e=>{const b=e.target.closest("button");if(b){gicon=b.dataset.k;gpick();buzz(8)}};
$("gcancel").onclick=()=>closeSheet($("gdlg"));
$("gdlg").addEventListener("cancel",e=>{e.preventDefault();closeSheet($("gdlg"))});
$("gdlg").addEventListener("click",e=>{if(e.target===$("gdlg"))closeSheet($("gdlg"))});
$("gsave").onclick=()=>{
  const name=$("gnm").value.trim(),target=Math.round(Number($("gtg").value)),dl=$("gdl").value;
  const f=m=>{const e=$("gerr");e.textContent=m;e.classList.remove("shake");void e.offsetWidth;e.classList.add("shake");buzz(30)};
  if(!name)return f("Isi nama goal.");if(!(target>0))return f("Isi target lebih dari 0.");
  goals.push({id:Date.now().toString(36),name,icon:gicon,target,deadline:dl||"",dep:[]});
  wr(GK,goals);buzz(15);closeSheet($("gdlg"));renderGoals();
};
function renderDet(){
  const g=goals.find(x=>x.id===gcur);if(!g)return;
  const sv=gSaved(g),pct=Math.round(sv/g.target*100);
  const deps=[...(g.dep||[])].sort((a,b)=>b.d.localeCompare(a.d)||b.id.localeCompare(a.id));
  $("gdn").textContent=g.name;
  $("gdb").innerHTML=`<div class="dsum"><b>${rp(sv)}</b><small>dari ${rp(g.target)} · ${pct}%${g.deadline?" · tenggat "+gDate(g.deadline):""}</small></div>
  <div class="grp">${MS.map(m=>{const t=Math.round(g.target*m/100);return `<div class="msr"><span>${m}% · ${rp(t)}</span>${sv>=t?'<span class="ok">'+I("check")+'Tercapai</span>':'<small style="color:var(--sec)">sisa '+rp(t-sv)+'</small>'}</div>`}).join("")}</div>
  <div class="grp"><div class="fr"><span>Setor (Rp)</span><input id="dpa" type="number" inputmode="numeric" min="1" placeholder="0"></div></div>
  <button class="abtn" id="dpb">Tambah Setoran</button><div class="aerr" id="derr"></div>
  <h2 style="margin:12px 4px 6px">Riwayat setoran</h2>
  <div class="grp">${deps.length?deps.map(d=>`<div class="dep" style="padding:10px 16px"><span>${gDate(d.d)}</span><b>${rp(d.a)}</b><button class="bdel" data-d="${d.id}" aria-label="Hapus setoran">${I("trash")}</button></div>`).join(""):'<div class="empty" style="padding:18px">Belum ada setoran.</div>'}</div>
  <button class="dbtn" id="gdel" style="margin-top:4px">Hapus Goal</button>`;
}
$("gl").onclick=e=>{const c=e.target.closest(".gc");if(!c)return;gcur=c.dataset.id;renderDet();$("gddlg").classList.remove("closing");$("gddlg").showModal()};
$("gdclose").onclick=()=>closeSheet($("gddlg"));
$("gddlg").addEventListener("cancel",e=>{e.preventDefault();closeSheet($("gddlg"))});
$("gddlg").addEventListener("click",e=>{if(e.target===$("gddlg"))closeSheet($("gddlg"))});
$("gdb").onclick=e=>{
  const g=goals.find(x=>x.id===gcur);if(!g)return;
  if(e.target.closest("#dpb")){
    const a=Math.round(Number($("dpa").value)),er=$("derr");
    if(!(a>0)){er.textContent="Isi jumlah setoran lebih dari 0.";er.classList.remove("shake");void er.offsetWidth;er.classList.add("shake");buzz(30);return}
    const before=gSaved(g);g.dep=g.dep||[];g.dep.push({id:Date.now().toString(36),d:today(),a});wr(GK,goals);
    const hit=[100,75,50,25].find(m=>before<g.target*m/100&&before+a>=g.target*m/100);
    renderDet();renderGoals();buzz(15);if(hit)toast(hit===100?"Goal tercapai! Selamat!":"Milestone "+hit+"% tercapai!");return;
  }
  const d=e.target.closest(".bdel");
  if(d){arm(d,()=>{g.dep=g.dep.filter(x=>x.id!==d.dataset.d);wr(GK,goals);buzz(20);renderDet();renderGoals()});return}
  const x=e.target.closest("#gdel");
  if(x)arm(x,()=>{goals=goals.filter(y=>y.id!==gcur);wr(GK,goals);buzz(20);closeSheet($("gddlg"));renderGoals()},"Yakin hapus goal? Ketuk lagi");
};

/* budget per kategori */
let buds=[],BK="starsave:bud:guest",bcat=null,bdelT=null;
function bud(list){
  const sp={};list.filter(t=>t.type==="expense").forEach(t=>sp[t.category]=(sp[t.category]||0)+t.amount);
  $("bl").innerHTML=buds.length?buds.map((b,i)=>{
    const m=meta("expense",b.category),v=sp[b.category]||0,pct=Math.round(v/b.limit*100),over=v>b.limit;
    const col=over?"#ff3b30":pct>=80?"#ff9f0a":"#c26bdb";
    return `<div class="bi" data-c="${esc(b.category)}" style="animation-delay:${Math.min(i,8)*50}ms"><span class="ico" style="background:${m[2]}26;color:${m[2]}">${IA(m[1])}</span><div class="bm"><div class="bt1"><b>${esc(b.category)}</b><span>${rp(v)}</span></div><div class="bbar"><i data-w="${Math.min(100,pct)}" style="background:${col}"></i></div><small class="${over?"over":""}">${over?"Melebihi "+rp(v-b.limit)+" · ":""}dari ${rp(b.limit)}</small></div><button class="bdel" data-c="${esc(b.category)}" aria-label="Hapus budget">${I("trash")}</button></div>`}).join("")
  :'<div class="empty" style="padding:28px 16px"><i>'+I("pie")+'</i>Belum ada budget.<br>Ketuk Tambah untuk membuatnya.</div>';
  requestAnimationFrame(()=>requestAnimationFrame(()=>document.querySelectorAll(".bbar i").forEach(i=>i.style.width=i.dataset.w+"%")));
}
function bchips(){$("bchips").innerHTML=CATS.expense.map(c=>`<button class="chip${bcat===c[0]?" on":""}" data-c="${c[0]}"><span style="color:${c[2]}">${IA(c[1])}</span>${c[0]}</button>`).join("")}
function bfail(m){const e=$("berr");e.textContent=m;e.classList.remove("shake");void e.offsetWidth;e.classList.add("shake");buzz(30)}
function openBud(cat){
  bcat=cat||null;const b=cat?buds.find(x=>x.category===cat):null;
  $("btitle").textContent=b?"Ubah Budget":"Budget Baru";$("bamt").value=b?b.limit:"";$("berr").textContent="";bchips();
  $("bdlg").classList.remove("closing");$("bdlg").showModal();
  if(!b)setTimeout(()=>$("bamt").focus({preventScroll:true}),350);
}
$("abud").onclick=()=>openBud();
$("bchips").onclick=e=>{const c=e.target.closest(".chip");if(!c)return;bcat=c.dataset.c;bchips();const ex=buds.find(x=>x.category===bcat);if(ex&&!$("bamt").value)$("bamt").value=ex.limit;buzz(8)};
$("bcancel").onclick=()=>closeSheet($("bdlg"));
$("bdlg").addEventListener("cancel",e=>{e.preventDefault();closeSheet($("bdlg"))});
$("bdlg").addEventListener("click",e=>{if(e.target===$("bdlg"))closeSheet($("bdlg"))});
$("bsave").onclick=()=>{
  const v=Math.round(Number($("bamt").value));
  if(!bcat)return bfail("Pilih kategori dulu.");
  if(!(v>0))return bfail("Isi batas lebih dari 0.");
  const ex=buds.find(x=>x.category===bcat);
  if(ex)ex.limit=v;else buds.push({id:Date.now().toString(36),category:bcat,limit:v});
  wr(BK,buds);buzz(15);closeSheet($("bdlg"));render(false);
};
$("bl").onclick=e=>{
  const d=e.target.closest(".bdel");
  if(d){
    if(d.classList.contains("arm")){buds=buds.filter(x=>x.category!==d.dataset.c);wr(BK,buds);buzz(20);render(false)}
    else{document.querySelectorAll(".bdel.arm").forEach(x=>{x.classList.remove("arm");x.innerHTML=I("trash")});d.classList.add("arm");d.textContent="Hapus?";clearTimeout(bdelT);bdelT=setTimeout(()=>{if(d.isConnected){d.classList.remove("arm");d.innerHTML=I("trash")}},3000)}
    return;
  }
  const r=e.target.closest(".bi");if(r)openBud(r.dataset.c);
};

/* pengumuman */
const ANN=[
 {id:3,d:"18 Nov 2026",t:"Selamat datang di Starsave",b:"Starsave masih versi awal. Catat pemasukan dan pengeluaranmu, lalu lihat ringkasannya setiap bulan."},
 {id:2,d:"18 Nov 2026",t:"Datamu tersimpan di perangkat",b:"Data tersimpan di browser ini, jadi tidak ikut pindah ke perangkat lain. Sinkronisasi antar perangkat sedang direncanakan."},
 {id:1,d:"18 Nov 2026",t:"Fitur yang akan datang",b:"Budget per kategori, scan struk, dan target tabungan sedang direncanakan. Belum ada tanggal rilis."}
];
const annSeen=()=>{try{return +localStorage.getItem("starsave:ann")||0}catch(e){return 0}};
function annDot(){$("andot").hidden=annSeen()>=ANN[0].id}
function closeSheet(d){d.classList.add("closing");d.addEventListener("animationend",()=>{d.close();d.classList.remove("closing")},{once:true})}
$("an").onclick=()=>{
  const seen=annSeen();
  $("alist").innerHTML=ANN.map((a,i)=>`<div class="ann" style="animation-delay:${i*70}ms"><div class="at"><b>${a.t}</b>${a.id>seen?"<u>Baru</u>":""}</div><small>${a.d}</small><p>${a.b}</p></div>`).join("");
  try{localStorage.setItem("starsave:ann",String(ANN[0].id))}catch(e){}
  annDot();buzz(8);$("adlg").classList.remove("closing");$("adlg").showModal();
};
$("aclose").onclick=()=>closeSheet($("adlg"));
$("adlg").addEventListener("cancel",e=>{e.preventDefault();closeSheet($("adlg"))});
$("adlg").addEventListener("click",e=>{if(e.target===$("adlg"))closeSheet($("adlg"))});
annDot();

/* swipe untuk hapus */
let sw=null,moved=false;
const list=$("list");
list.addEventListener("pointerdown",e=>{
  const fg=e.target.closest(".fg");if(!fg)return;
  document.querySelectorAll(".item.open").forEach(i=>{if(i!==fg.parentNode)i.classList.remove("open")});
  sw={fg,item:fg.parentNode,x:e.clientX,y:e.clientY,base:fg.parentNode.classList.contains("open")?-80:0,cx:0};moved=false;
});
list.addEventListener("pointermove",e=>{
  if(!sw)return;const dx=e.clientX-sw.x,dy=e.clientY-sw.y;
  if(!moved&&(Math.abs(dy)>Math.abs(dx)||Math.abs(dx)<8)){if(Math.abs(dy)>10)sw=null;return}
  moved=true;sw.fg.classList.add("drag");
  let x=sw.base+dx;x=x<-80?-80+(x+80)/4:Math.min(0,x);
  sw.cx=x;sw.fg.style.transform=`translateX(${x}px)`;
});
const endSwipe=()=>{
  if(!sw)return;const{fg,item,cx}=sw;
  if(moved){fg.classList.remove("drag");fg.style.transform="";item.classList.toggle("open",cx<-40)}
  sw=null;setTimeout(()=>moved=false,0);
};
list.addEventListener("pointerup",endSwipe);list.addEventListener("pointercancel",endSwipe);
list.addEventListener("click",e=>{
  if(moved)return;
  const del=e.target.closest(".del");
  if(del){const it=del.parentNode;it.style.height=it.offsetHeight+"px";void it.offsetHeight;it.style.height="0";it.style.opacity="0";buzz(20);
    setTimeout(()=>{txs=txs.filter(t=>t.id!==it.dataset.id);persist();render(false)},300);return}
  const fg=e.target.closest(".fg");if(!fg)return;
  const it=fg.parentNode;
  if(it.classList.contains("open"))it.classList.remove("open");else openForm(it.dataset.id);
});

/* judul kecil saat scroll */
addEventListener("scroll",()=>$("nav").classList.toggle("s",scrollY>40),{passive:true});

/* akun: landing → masuk/daftar → dashboard (prototipe, disimpan di browser) */
const U="starsave:users",S="starsave:session";
const rdS=()=>{try{return JSON.parse(sessionStorage.getItem(S)||"null")}catch(e){return null}};
const ses=(email,keep)=>{try{(keep?localStorage:sessionStorage).setItem(S,JSON.stringify(email))}catch(e){}};
const rd=k=>{try{return JSON.parse(localStorage.getItem(k)||"null")}catch(e){return null}};
const wr=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const sha=async s=>[...new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s)))].map(x=>x.toString(16).padStart(2,"0")).join("");
let mode="login";
function show(v){["landing","auth","app"].forEach(i=>$(i).hidden=i!==v);scrollTo(0,0)}
function setMode(m){mode=m;const L=m==="login";
  $("fname").hidden=L;$("demo").hidden=!L;$("rowopt").hidden=!L;$("lgn").hidden=!L;$("reg").hidden=L;
  $("atitle").textContent=L?"Masuk ke akunmu":"Buat akun baru";$("asub").textContent=L?"Masuk":"Daftar";
  $("apw").autocomplete=L?"current-password":"new-password";$("aerr").textContent=""}
function toast(m){const t=$("toast");t.textContent=m;t.classList.add("show");clearTimeout(t._h);t._h=setTimeout(()=>t.classList.remove("show"),3600)}
function aerr(m){const e=$("aerr");e.textContent=m;e.classList.remove("shake");void e.offsetWidth;e.classList.add("shake");buzz(30)}
function enter(email){
  const u=(rd(U)||{})[email];curEmail=email;KEY="starsave:tx:"+email;txs=load();BK="starsave:bud:"+email;{const b=rd(BK);buds=Array.isArray(b)?b:[]}GK="starsave:goal:"+email;{const g=rd(GK);goals=Array.isArray(g)?g:[]}AK="starsave:asset:"+email;{const a=rd(AK);assets=Array.isArray(a)?a:[]}
  GREET="Halo, "+((u&&u.name)||"teman");$("hello").textContent=GREET;
  $("pname").textContent=(u&&u.name)||"Teman";$("pmail").textContent=email;$("pav").textContent=((u&&u.name)||"S").trim().charAt(0).toUpperCase();showTab("home");
  cur=new Date(now.getFullYear(),now.getMonth(),1);show("app");render(true);
}
document.querySelectorAll("[data-go]").forEach(b=>b.onclick=()=>{setMode(b.dataset.go);show("auth")});
$("aback").onclick=()=>show("landing");
$("mLogin").onclick=()=>setMode("login");$("mReg").onclick=()=>setMode("register");
$("auth").addEventListener("keydown",e=>{if(e.key==="Enter")$("asub").click()});
$("asub").onclick=async()=>{
  const email=$("aem").value.trim().toLowerCase(),pw=$("apw").value,name=$("anm").value.trim();
  if(!/^\S+@\S+\.\S+$/.test(email))return aerr("Email tidak valid.");
  if(pw.length<6)return aerr("Kata sandi minimal 6 karakter.");
  const users=rd(U)||{};
  try{
    if(mode==="register"){
      if(!name)return aerr("Isi nama kamu.");
      if(users[email])return aerr("Email sudah terdaftar. Silakan masuk.");
      const salt=crypto.randomUUID();users[email]={name,salt,hash:await sha(salt+pw)};wr(U,users);
    }else{
      const u=users[email];
      if(!u||u.hash!==await sha(u.salt+pw))return aerr("Email atau kata sandi salah.");
    }
  }catch(e){return aerr("Browser ini tidak mendukung fitur akun.")}
  ses(email,$("arem").checked);$("apw").value="";buzz(15);enter(email);
};
$("out").onclick=()=>{try{localStorage.removeItem(S);sessionStorage.removeItem(S)}catch(e){}buzz(10);show("landing")};

const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add("in");io.unobserve(e.target)}}),{threshold:.15});
document.querySelectorAll(".rv").forEach(el=>io.observe(el));

const CH=["Catat pemasukan","Catat pengeluaran","Kategori bawaan","Ringkasan bulanan","Pindah antar bulan","Geser untuk hapus","Ubah transaksi","Tanpa rekening bank","Bisa offline","Anggaran per kategori|Segera","Scan struk|Segera","Grafik tren|Segera"];
const chipHTML=CH.map(c=>{const[a,b]=c.split("|");return `<span class="cp">${a}${b?"<u>"+b+"</u>":""}</span>`}).join("");
$("chips2").innerHTML=chipHTML+chipHTML;
document.querySelectorAll("[data-sc]").forEach(b=>b.onclick=()=>{const t=$(b.dataset.sc);if(t)t.scrollIntoView({behavior:"smooth"})});

/* bahasa landing: ID / EN */
const EN={"Transaksi":"Transactions","Pengeluaran per kategori":"Spending by category","Belanja":"Shopping","Hiburan":"Entertainment","Buka lewat browser":"Open in your browser","Lebih privat":"More private","Gratis dicoba · Tanpa rekening bank":"Free to try · No bank account needed","Halo, Rani":"Hi, Rani","Pemasukan":"Income","Pengeluaran":"Expenses","Lihat semua":"See all","Makan siang":"Lunch","Transportasi":"Transport","Gaji":"Salary","Makanan · 72% dari pengeluaran":"Food · 72% of spending","Struk ter-scan":"Scanned receipt","Minimarket · 4 item":"Minimarket · 4 items","Tabungan bulan ini":"Savings this month","Sisa dari pemasukan":"Left from income","Kategori terbesar":"Top category","Makanan":"Food","✨ Gratis dicoba · Tanpa rekening bank":"✨ Free to try · No bank account needed","Masuk":"Log in","Daftar":"Sign up","Aplikasi catat keuangan pribadi":"Personal finance tracker","Catat tiap rupiah,":"Track every rupiah,","tabungan makin cepat naik.":"watch your savings grow faster.","Starsave bantu kamu melihat ke mana uang pergi, tanpa spreadsheet, tanpa ribet.":"Starsave helps you see where your money goes. No spreadsheets, no hassle.","Daftar Sekarang →":"Sign Up Now →","Lihat Fitur":"See Features","Bisa dipakai di HP dan laptop":"Works on phone and laptop","Saldo bulan ini":"This month’s balance","Masuk Rp 8.000.000":"In Rp 8.000.000","Keluar Rp 3.750.000":"Out Rp 3.750.000","Transaksi terbaru":"Recent transactions","🍜 Makan siang":"🍜 Lunch","🚌 Transportasi":"🚌 Transport","💰 Gaji":"💰 Salary","📉 Pengeluaran makan 72%":"📉 Food spending 72%","✅ Tercatat otomatis":"✅ Logged automatically","Tampilan ilustrasi":"Illustrative view","Catat, atur, dan pantau.":"Track, plan, and monitor.","Semua di satu aplikasi.":"All in one app.","Catat transaksi":"Log transactions","Tekan +, isi nominal.":"Tap +, enter the amount.","Langsung tercatat.":"Logged instantly.","Pemasukan dan pengeluaran dalam satu form":"Income and expenses in one form","Pilih kategori dengan sekali ketuk":"Pick a category with one tap","Ubah atau hapus kapan saja, cukup geser":"Edit or delete anytime, just swipe","Tambah Transaksi":"Add Transaction","🍜 Makanan":"🍜 Food","Simpan":"Save","Ringkasan":"Summary","Lihat ke mana uangmu pergi.":"See where your money goes.","Bulan demi bulan.":"Month by month.","Saldo, pemasukan, dan pengeluaran sekilas":"Balance, income, and expenses at a glance","Rincian pengeluaran per kategori":"Spending breakdown by category","Pindah antar bulan dengan mudah":"Switch between months easily","Pengeluaran Bulan Ini":"This Month’s Spending","🎬 Hiburan":"🎬 Entertainment","Segera hadir":"Coming soon","Scan struk.":"Scan receipts.","Sisanya biar otomatis.":"Let automation do the rest.","Foto struk belanja lewat kamera":"Snap a photo of your receipt","Nominal dan item terbaca otomatis":"Amounts and items read automatically","Tinggal cek, lalu simpan":"Just review, then save","Struk Belanja":"Shopping Receipt","Lebih dari sekadar catat pengeluaran.":"More than just tracking expenses.","Catat pemasukan":"Log income","Catat pengeluaran":"Log expenses","Kategori bawaan":"Built-in categories","Ringkasan bulanan":"Monthly summary","Pindah antar bulan":"Switch months","Geser untuk hapus":"Swipe to delete","Ubah transaksi":"Edit transactions","Tanpa rekening bank":"No bank account needed","Bisa offline":"Works offline","Anggaran per kategori":"Budget per category","Scan struk":"Receipt scan","Grafik tren":"Trend charts","Segera":"Soon","Terasa seperti aplikasi":"Feels like an app","di HP-mu.":"on your phone.","📱 Buka lewat browser":"📱 Open in your browser","Tidak perlu unduh dari toko aplikasi. Buka Starsave di HP atau laptop, langsung pakai.":"No app store download needed. Open Starsave on your phone or laptop and start using it.","🔒 Lebih privat":"🔒 More private","Datamu tersimpan di perangkatmu sendiri. Tanpa menghubungkan rekening bank.":"Your data stays on your own device. No bank account linking.","Pertanyaan,":"Questions,","terjawab.":"answered.","Apakah Starsave gratis?":"Is Starsave free?","Starsave masih tahap awal dan bisa dicoba tanpa biaya.":"Starsave is in its early stage and can be tried at no cost.","Di mana datanya disimpan?":"Where is my data stored?","Saat ini di browser perangkat yang kamu pakai, jadi tidak ikut pindah ke perangkat lain.":"Currently in the browser of the device you use, so it does not move to other devices.","Apakah perlu menghubungkan rekening bank?":"Do I need to link a bank account?","Tidak. Kamu mencatat transaksi sendiri.":"No. You log your own transactions.","Kapan scan struk tersedia?":"When will receipt scanning be available?","Fitur ini sedang direncanakan dan belum punya tanggal rilis.":"This feature is planned and has no release date yet.","Jangan tunggu gaji besar,":"Don’t wait for a big salary,","mulai catat hari ini.":"start tracking today.","Atur pengeluaran, lihat pola uangmu, dan wujudkan targetmu.":"Manage spending, see your money patterns, and reach your goals.","Aplikasi catat keuangan pribadi yang sederhana dan rapi.":"A simple, tidy personal finance tracker."};
const orig=new WeakMap();let lang="id";
Object.assign(EN,{
"Dashboard":"Dashboard","Aset":"Assets","Laporan":"Reports","Ekspor":"Export","Profil":"Profile","Ringkasan":"Summary",
"SEKILAS BULAN INI":"THIS MONTH AT A GLANCE","saldo bulan ini":"this month\u2019s balance","PEMASUKAN":"INCOME","PENGELUARAN":"EXPENSES",
"Belum ada transaksi bulan ini.":"No transactions this month.","Belum ada pengeluaran bulan ini.":"No expenses this month.",
"Catat pemasukan supaya sisa saldo terbaca.":"Log income so the remaining balance can be read.","Pengeluaran sudah melebihi pemasukan.":"Expenses already exceed income.",
"Menu Utama":"Main Menu","Baru":"New","HARI":"DAY","Progres Pengeluaran":"Spending Progress","KEBUTUHAN":"NEEDS","KEINGINAN":"WANTS","TABUNGAN":"SAVINGS",
"Masih aman":"Still safe","Hati-hati":"Careful","Melebihi porsi":"Over budget","Belum nabung nih?":"No savings yet?","Terus semangat":"Keep it up","Target tercapai":"Target reached","Belum ada pemasukan":"No income yet",
"Porsi 50/30/20 dari pemasukan bulan ini.":"50/30/20 split of this month\u2019s income.","Catat pemasukan untuk melihat porsi 50/30/20.":"Log income to see the 50/30/20 split.",
"Aktivitas Bulan Ini":"This Month\u2019s Activity","SN":"MO","SL":"TU","RB":"WE","KM":"TH","JM":"FR","SB":"SA","MG":"SU",
"Budget bulan ini":"This month\u2019s budget","Tambah":"Add","Belum ada budget.":"No budgets yet.","Ketuk Tambah untuk membuatnya.":"Tap Add to create one.",
"Budget Baru":"New Budget","Ubah Budget":"Edit Budget","Batal":"Cancel","Batas pengeluaran per bulan untuk kategori ini.":"Monthly spending limit for this category.",
"Pilih kategori dulu.":"Pick a category first.","Isi batas lebih dari 0.":"Enter a limit above 0.","Hapus?":"Delete?",
"Tagihan":"Bills","Kesehatan":"Health","Lainnya":"Other","Ketuk + untuk menambah.":"Tap + to add one.",
"Transaksi Baru":"New Transaction","Ubah Transaksi":"Edit Transaction","Tanggal":"Date","Catatan":"Note","Opsional":"Optional","Hapus Transaksi":"Delete Transaction",
"Yakin? Ketuk lagi untuk menghapus":"Sure? Tap again to delete","Isi jumlah lebih dari 0.":"Enter an amount above 0.","Pilih tanggal.":"Pick a date.","Pilih kategori.":"Pick a category.","Isi total lebih dari 0.":"Enter a total above 0.",
"Mimpi besar, mulai dari recehan.":"Big dreams start small.","Belum ada goal.":"No goals yet.","Ketuk + untuk membuat mimpi pertamamu.":"Tap + to create your first dream.",
"Goal Baru":"New Goal","Nama":"Name","Tenggat":"Deadline","Tenggat (opsional)":"Deadline (optional)","Tanpa tenggat":"No deadline","Contoh: Dana liburan":"E.g. Vacation fund","Isi nama goal.":"Enter a goal name.","Isi target lebih dari 0.":"Enter a target above 0.","Pilih tenggat.":"Pick a deadline.",
"Tutup":"Close","Setor (Rp)":"Deposit (Rp)","Tambah Setoran":"Add Deposit","Riwayat setoran":"Deposit history","Belum ada setoran.":"No deposits yet.","Belum ada setoran":"No deposits yet",
"Hapus Goal":"Delete Goal","Yakin hapus goal? Ketuk lagi":"Sure? Tap again to delete","Tercapai":"Reached","Goal tercapai! Selamat!":"Goal reached! Congratulations!","Isi jumlah setoran lebih dari 0.":"Enter a deposit above 0.",
"TOTAL ASET":"TOTAL ASSETS","Belum ada aset":"No assets yet","Belum ada aset.":"No assets yet.","Ketuk + untuk mencatat tabungan, investasi, emas, dan lainnya.":"Tap + to record savings, investments, gold, and more.",
"Dompet":"Wallet","Investasi":"Investment","Emas":"Gold","Properti":"Property","Kendaraan":"Vehicle","tertaut ke goal":"linked to a goal",
"Aset Baru":"New Asset","Contoh: Tabungan BCA":"E.g. Savings account","Nilai (Rp)":"Value (Rp)","Isi nama aset.":"Enter an asset name.","Isi nilai aset.":"Enter the asset value.",
"Nilai baru (Rp)":"New value (Rp)","Perbarui Nilai":"Update Value","Tautkan ke goal":"Link to goal","Tidak ditautkan":"Not linked","Belum ada goal. Buat dulu di menu Goals.":"No goals yet. Create one in Goals first.",
"Riwayat nilai":"Value history","Hapus Aset":"Delete Asset","Yakin hapus aset? Ketuk lagi":"Sure? Tap again to delete","Nilai aset diperbarui.":"Asset value updated.","Isi nilai baru.":"Enter a new value.","Pantau kekayaanmu, satu tempat.":"Track your wealth in one place.",
"1 Bln":"1 Mo","3 Bln":"3 Mo","6 Bln":"6 Mo","12 Bln":"12 Mo","Pahami arus uangmu dari waktu ke waktu.":"Understand your cash flow over time.","Defisit":"Deficit","Tingkat tabungan":"Savings rate",
"Arus uang per minggu":"Cash flow per week","Arus uang per bulan":"Cash flow per month","Pengeluaran terbesar":"Largest expenses","Catatan singkat":"Quick notes","Belum ada transaksi di periode ini.":"No transactions in this period.",
"Pengeluaran melebihi pemasukan di periode ini.":"Expenses exceed income in this period.","Simpan datamu ke file.":"Save your data to a file.","Bulan ini":"This month","Semua":"All","Semua periode":"All periods",
"Laporan PDF (.pdf)":"PDF Report (.pdf)","Ringkasan, kategori, dan daftar transaksi, siap dibaca atau dicetak":"Summary, categories, and transaction list, ready to read or print",
"Empat sheet: Transaksi, Budget, Goals, dan Aset":"Four sheets: Transactions, Budget, Goals, and Assets","Daftar transaksi, bisa dibuka di Excel atau Google Sheets":"Transaction list, opens in Excel or Google Sheets",
"Cadangan data (.json)":"Data backup (.json)","Semua data Starsave untuk disimpan sebagai cadangan":"All Starsave data, to keep as a backup",
"Cadangan JSON selalu berisi semua data. PDF, Excel, dan CSV mengikuti periode di atas.":"JSON backups always contain all data. PDF, Excel, and CSV follow the period above.",
"Ekspor file hanya tersedia saat halaman dibuka di claude.ai.":"File export is only available when the page is opened in claude.ai.",
"Tunggu sebentar, lalu coba lagi.":"Wait a moment, then try again.","File terlalu besar untuk diekspor.":"File is too large to export.","Ekspor file tidak tersedia di tampilan ini.":"File export isn\u2019t available in this view.",
"Modul Excel gagal dimuat. Coba CSV.":"The Excel module failed to load. Try CSV.","Modul PDF gagal dimuat. Coba CSV atau Excel.":"The PDF module failed to load. Try CSV or Excel.","Gagal menyiapkan file. Coba format lain.":"Couldn\u2019t prepare the file. Try another format.",
"Scan Struk":"Scan Receipt","Foto struk, langsung tercatat":"Snap a receipt, logged instantly","Starsave butuh izin kamera untuk memotret struk. Fotonya tidak disimpan di Starsave.":"Starsave needs camera permission to photograph receipts. The photo isn\u2019t stored in Starsave.",
"Izinkan & Buka Kamera":"Allow & Open Camera","Ambil foto lewat kamera HP":"Take a photo with your phone camera","Pilih dari galeri":"Choose from gallery",
"Posisikan struk di dalam bingkai. Pastikan terang dan tidak buram.":"Place the receipt inside the frame. Make sure it\u2019s bright and not blurry.","Membaca struk\u2026":"Reading receipt\u2026","Batal ":"Cancel",
"Toko/Catatan":"Store/Note","Nama toko":"Store name","Total (Rp)":"Total (Rp)","Simpan sebagai Transaksi":"Save as Transaction","Foto Ulang":"Retake","Coba lagi":"Try again","Isi manual":"Enter manually",
"Struk tersimpan sebagai transaksi.":"Receipt saved as a transaction.","Periksa lagi sebelum menyimpan.":"Review before saving.","Isi detail struk secara manual.":"Enter the receipt details manually.",
"Pembacaan otomatis belum tersedia di sini. Isi detail dari foto struk secara manual.":"Automatic reading isn\u2019t available here. Enter the receipt details manually.",
"Pengumuman":"Announcements","Selamat datang di Starsave":"Welcome to Starsave","Starsave masih versi awal. Catat pemasukan dan pengeluaranmu, lalu lihat ringkasannya setiap bulan.":"Starsave is still an early version. Log your income and expenses, then see the summary every month.",
"Datamu tersimpan di perangkat":"Your data is stored on your device","Data tersimpan di browser ini, jadi tidak ikut pindah ke perangkat lain. Sinkronisasi antar perangkat sedang direncanakan.":"Data is stored in this browser, so it doesn\u2019t move to other devices. Cross-device sync is planned.",
"Fitur yang akan datang":"Upcoming features","Budget per kategori, scan struk, dan target tabungan sedang direncanakan. Belum ada tanggal rilis.":"Budgets per category, receipt scanning, and savings goals are planned. No release date yet.",
"Mode gelap segera hadir.":"Dark mode coming soon.","Panduan segera hadir.":"Guide coming soon.","Data tersimpan di browser ini dan bisa dipakai offline.":"Data is stored in this browser and works offline.","Keluar":"Log out",
"Aplikasi kelola keuangan pribadi.":"Personal finance management app.","Masuk ke akunmu":"Log in to your account","Buat akun baru":"Create a new account","Nama lengkap":"Full name","Alamat Email":"Email address",
"Ingat saya":"Remember me","Lupa Password?":"Forgot password?","atau":"or","Lanjutkan dengan Google":"Continue with Google","Cuma mau coba?":"Just want to try?","Isi akun demo":"Fill demo account",
"Belum punya akun?":"Don\u2019t have an account?","Sudah punya akun?":"Already have an account?","Akun dan data tersimpan di browser ini (belum ada server).":"Accounts and data are stored in this browser (no server yet).",
"\u2039 Kembali":"\u2039 Back","Email tidak valid.":"Invalid email.","Kata sandi minimal 6 karakter.":"Password must be at least 6 characters.","Email sudah terdaftar. Silakan masuk.":"Email already registered. Please log in.",
"Email atau kata sandi salah.":"Wrong email or password.","Browser ini tidak mendukung fitur akun.":"This browser doesn\u2019t support account features.","Isi nama kamu.":"Enter your name.",
"Reset password belum tersedia di prototipe ini (perlu server email).":"Password reset isn\u2019t available in this prototype (needs an email server).",
"Login Google belum aktif di prototipe ini. Perlu OAuth Client ID dari Google dan server untuk memverifikasi.":"Google login isn\u2019t active in this prototype. It needs a Google OAuth Client ID and a server to verify.",
"Akun demo terisi. Tekan Masuk.":"Demo account filled in. Tap Log in.",
"Ubah nama":"Edit name","Tema":"Theme","Terang":"Light","Gelap":"Dark","Otomatis":"Auto","Preferensi":"Preferences","Fitur lainnya":"More features","Ubah foto":"Change photo","Hapus foto":"Remove photo","Foto profil diperbarui.":"Profile photo updated.","Foto dihapus.":"Photo removed.","File harus berupa gambar.":"File must be an image.","Gambar tidak bisa dibaca.":"Could not read that image.","Ubah foto profil":"Change profile photo","Bahasa":"Language","Sembunyikan saldo":"Hide balance","Getaran":"Haptics","Keamanan":"Security","Ubah password":"Change password",
"Data":"Data","Ekspor data":"Export data","Impor cadangan (.json)":"Import backup (.json)","Hapus semua data":"Delete all data","Akun":"Account","Hapus akun":"Delete account",
"Starsave versi 0.1 (prototipe)":"Starsave version 0.1 (prototype)","Ubah Nama":"Edit Name","Ubah Password":"Change Password","Saat ini":"Current","Ulangi":"Repeat","Min. 6 karakter":"Min. 6 characters",
"Nama diperbarui.":"Name updated.","Password diperbarui.":"Password updated.","Password baru minimal 6 karakter.":"New password must be at least 6 characters.","Konfirmasi password tidak sama.":"Password confirmation doesn\u2019t match.",
"Password saat ini salah.":"Current password is wrong.","Hapus semua data?":"Delete all data?","Semua transaksi, budget, goals, dan aset di akun ini akan dihapus permanen. Ekspor dulu kalau perlu cadangan.":"All transactions, budgets, goals, and assets in this account will be permanently deleted. Export first if you need a backup.",
"Hapus semua":"Delete all","Hapus akun?":"Delete account?","Akun ini dan seluruh datanya di browser ini akan dihapus permanen.":"This account and all its data in this browser will be permanently deleted.",
"Impor cadangan?":"Import backup?","Impor":"Import","Semua data dihapus.":"All data deleted.","Akun dihapus.":"Account deleted.","Cadangan diimpor.":"Backup imported.",
"File tidak bisa dibaca sebagai JSON cadangan.":"The file couldn\u2019t be read as a JSON backup.","Ini bukan file cadangan Starsave.":"This isn\u2019t a Starsave backup file."
});
const RX=[
[/^Halo, (.+)$/,"Hi, $1"],[/^Sisa (\d+)% dari pemasukan\.$/,"$1% of income left."],[/^Hari (\d+) dari (\d+)$/,"Day $1 of $2"],
[/^dari (Rp .+)$/,"of $1"],[/^Melebihi (Rp [\d.]+)$/,"Over by $1"],[/^sisa (Rp .+)$/,"left $1"],[/^tenggat (.+)$/,"deadline $1"],
[/^(\d+) setoran$/,"$1 deposits"],[/^(\d+) aset tertaut$/,"$1 linked assets"],[/^(\d+) aset tercatat$/,"$1 assets recorded"],[/^(\d+) transaksi$/,"$1 transactions"],
[/^(\d+) bulan sampai (.+)$/,"$1 months until $2"],[/^Milestone (\d+)% tercapai!$/,"$1% milestone reached!"],[/^Mgg (\d)$/,"Wk $1"],[/^Rincian item \((\d+)\)$/,"Item details ($1)"],
[/^Kategori terbesar: (.+) \((\d+)% dari pengeluaran\)\.$/,"Top category: $1 ($2% of spending)."],
[/^Pengeluaran naik (\d+)% dibanding bulan lalu\.$/,"Spending is up $1% from last month."],[/^Pengeluaran turun (\d+)% dibanding bulan lalu\.$/,"Spending is down $1% from last month."],
[/^Pengeluaran naik (\d+)% dibanding (\d+) bulan sebelumnya\.$/,"Spending is up $1% from the previous $2 months."],[/^Pengeluaran turun (\d+)% dibanding (\d+) bulan sebelumnya\.$/,"Spending is down $1% from the previous $2 months."],
[/^Bulan paling boros: (.+) \((Rp .+)\)\.$/,"Highest-spending month: $1 ($2)."],[/^Kamu menyisihkan (\d+)% dari pemasukan\.$/,"You saved $1% of your income."],
[/^(\d+)% vs periode lalu$/,"$1% vs previous period"],[/^Rata-rata keluar (Rp .+)\/bln$/,"Avg. spending $1/mo"],
[/^(.+): Masuk (Rp .+) \u00b7 Keluar (Rp .+)$/,"$1: In $2 \u00b7 Out $3"],[/^File diekspor: (.+)$/,"File exported: $1"],
[/^Keyakinan bacaan: (.+)\. Periksa lagi sebelum menyimpan\.$/,"Read confidence: $1. Review before saving."],
[/^Data saat ini diganti dengan isi file: (\d+) transaksi, (\d+) budget, (\d+) goals, (\d+) aset\.$/,"Current data will be replaced with the file contents: $1 transactions, $2 budgets, $3 goals, $4 assets."]
];
const LOC=()=>lang==="en"?"en-US":"id-ID";
const trv=new WeakMap(),badN=n=>{const p=n.parentNode;return !p||/^(SCRIPT|STYLE|TEXTAREA|OPTION)$/.test(p.nodeName)||!!(p.closest&&p.closest("[data-notr]"))};
function tr1(t){if(EN[t])return EN[t];for(const [r,o] of RX)if(r.test(t))return t.replace(r,o);return t}
function tr(t){const a=tr1(t);if(a!==t)return a;if(t.includes(" \u00b7 ")){const p=t.split(" \u00b7 "),q=p.map(tr1);if(q.some((x,i)=>x!==p[i]))return q.join(" \u00b7 ")}return t}
function trNode(n){
  const v=n.nodeValue;
  if(!orig.has(n))orig.set(n,v);else if(trv.has(n)&&v!==trv.get(n))orig.set(n,v);
  const o=orig.get(n),t=o.trim(),nv=(lang==="en"&&t)?o.replace(t,()=>tr(t)):o;
  trv.set(n,nv);if(n.nodeValue!==nv)n.nodeValue=nv;
}
function trTree(root){
  if(root.nodeType===3){if(!badN(root))trNode(root);return}
  if(root.nodeType!==1)return;
  const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode:n=>badN(n)?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_ACCEPT});let n;
  while((n=w.nextNode()))trNode(n);
  const els=[...root.querySelectorAll("[placeholder]")];if(root.matches&&root.matches("[placeholder]"))els.push(root);
  els.forEach(el=>{if(el.dataset.ph===undefined)el.dataset.ph=el.getAttribute("placeholder");el.setAttribute("placeholder",lang==="en"?(EN[el.dataset.ph]||el.dataset.ph):el.dataset.ph)});
}
let mo=null;
function watch(){if(mo)return;mo=new MutationObserver(ms=>{if(lang!=="en")return;for(const m of ms){if(m.type==="characterData"){if(!badN(m.target))trNode(m.target)}else m.addedNodes.forEach(trTree)}});mo.observe(document.body,{childList:true,subtree:true,characterData:true})}
function setLang(l){
  lang=l;watch();trTree(document.body);
  document.documentElement.lang=l;$("lgt").textContent=l.toUpperCase();
  $("lgm").querySelectorAll("button").forEach(b=>b.classList.toggle("on",b.dataset.l===l));
  try{localStorage.setItem("starsave:lang",l)}catch(e){}
}
function menu(o){$("lgm").hidden=!o;$("lgb").setAttribute("aria-expanded",String(o))}
$("lgb").onclick=e=>{e.stopPropagation();menu($("lgm").hidden)};
$("lgm").onclick=e=>{const b=e.target.closest("button");if(b){setLang(b.dataset.l);menu(false);buzz(8)}};
document.addEventListener("click",()=>menu(false));
try{const sl=localStorage.getItem("starsave:lang");if(sl==="en")setLang("en");else setLang("id")}catch(e){setLang("id")}

(()=>{const ph=$("phn");if(!ph)return;let v=0,t;
  const set=x=>{v=x;ph.dataset.v=v;$("sg").dataset.v=v};
  const auto=()=>{clearInterval(t);t=setInterval(()=>set(1-v),3800)};
  $("sg").addEventListener("click",e=>{const b=e.target.closest("button");if(b){set(+b.dataset.t);auto()}});
  auto();
})();
setMode("login");
(async()=>{try{const u=rd(U)||{};if(!u["demo@starsave.app"]){const salt=crypto.randomUUID();u["demo@starsave.app"]={name:"Demo",salt,hash:await sha(salt+"starsave123")};wr(U,u)}}catch(e){}})();
$("demoBtn").onclick=()=>{$("aem").value="demo@starsave.app";$("apw").value="starsave123";$("aerr").textContent="";toast("Akun demo terisi. Tekan Masuk.")};
$("peye").onclick=()=>{const i=$("apw");i.type=i.type==="password"?"text":"password"};
$("forgot").onclick=()=>toast("Reset password belum tersedia di prototipe ini (perlu server email).");
$("ggl").onclick=()=>toast("Login Google belum aktif di prototipe ini. Perlu OAuth Client ID dari Google dan server untuk memverifikasi.");
const sess=rd(S)||rdS();
if(sess&&(rd(U)||{})[sess])enter(sess);else show("landing");
