/* STARC otak lokal
   NLU buatan sendiri: tanpa server, tanpa model, tanpa kirim data keluar.
   Menggantikan stLocal() dari app.js. Dipakai saat Claude tidak tersedia. */
(function(){
"use strict";
const en=()=>lang==="en";
const T=(a,b)=>en()?b:a;
const pick=a=>a[Math.floor(Math.random()*a.length)];
const iso=d=>d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());
const base=()=>new Date(now.getFullYear(),now.getMonth(),now.getDate());
const addD=(d,n)=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+n);
const cap=s=>s?s[0].toUpperCase()+s.slice(1):s;
const R=(reply,actions,extra)=>Object.assign({reply,actions:actions||[]},extra||{});
const mem={pend:null,last:null};

/* ---------- teks ---------- */
const SLANG={yg:"yang",dr:"dari",utk:"untuk",bln:"bulan",hr:"hari",brp:"berapa",skrg:"sekarang",udh:"sudah",udah:"sudah",sy:"saya",gk:"tidak",ga:"tidak",gak:"tidak",nggak:"tidak",ngga:"tidak",enggak:"tidak",tdk:"tidak",krn:"karena",tp:"tapi",dgn:"dengan",jg:"juga",lg:"lagi",blm:"belum",bsk:"besok",kmrn:"kemarin",kemaren:"kemarin",thn:"tahun",mggu:"minggu",mgg:"minggu",gimana:"bagaimana",gmn:"bagaimana",kpn:"kapan"};
function norm(s){
  return String(s).toLowerCase().replace(/['\u2019`]/g,"").replace(/\s+/g," ").trim()
    .replace(/\b(pengeluaran|pemasukan|budget|aset|keuangan|transaksi|tabungan|goals?|uang)(ku|mu|nya)\b/g,"$1")
    .replace(/[a-z]+/g,w=>SLANG[w]||w);
}
function lev(a,b){
  if(a===b)return 0;if(Math.abs(a.length-b.length)>2)return 9;
  const m=[];for(let i=0;i<=a.length;i++)m[i]=[i];for(let j=1;j<=b.length;j++)m[0][j]=j;
  for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++)m[i][j]=Math.min(m[i-1][j]+1,m[i][j-1]+1,m[i-1][j-1]+(a[i-1]===b[j-1]?0:1));
  return m[a.length][b.length];
}
const words=t=>t.split(/[^a-z0-9]+/).filter(Boolean);

/* ---------- uang ---------- */
const SL={goceng:5000,seceng:1000,noceng:2000,ceban:10000,gopek:500,cepek:100000,goban:50000};
const UN={juta:1e6,jt:1e6,ribu:1e3,rb:1e3,k:1e3,m:1e6,million:1e6,thousand:1e3,miliar:1e9,milyar:1e9,billion:1e9};
function wordsVal(ws){
  const D={satu:1,dua:2,tiga:3,empat:4,lima:5,enam:6,tujuh:7,delapan:8,sembilan:9};
  let tot=0,ch=0,cu=0,half=false;
  for(const w of ws){
    if(D[w])cu=D[w];
    else if(w==="sepuluh")ch+=10;
    else if(w==="sebelas")ch+=11;
    else if(w==="belas"){ch+=cu+10;cu=0}
    else if(w==="puluh"){ch+=(cu||1)*10;cu=0}
    else if(w==="seratus")ch+=100;
    else if(w==="ratus"){ch+=(cu||1)*100;cu=0}
    else if(w==="setengah")half=true;
    else if(w==="seribu")tot+=1000;
    else if(w==="sejuta")tot+=1e6;
    else if(w==="ribu"||w==="juta"||w==="miliar"){
      const u=w==="ribu"?1e3:w==="juta"?1e6:1e9;
      if(half){tot+=.5*u;half=false}else{tot+=((ch+cu)||1)*u;ch=cu=0}
    }
  }
  return tot+ch+cu;
}
const WN=new Set("satu dua tiga empat lima enam tujuh delapan sembilan sepuluh sebelas belas puluh ratus ribu juta miliar seratus seribu sejuta setengah".split(" "));
/* semua nominal di teks: [{v,s,e}] dan teks tanpa nominal */
function money(t){
  const sp=[];
  t.replace(/\b(goceng|seceng|noceng|ceban|gopek|cepek|goban)\b/g,(m,w,i)=>{sp.push({v:SL[w],s:i,e:i+m.length});return m});
  const re=/(rp\.?\s*)?(\d{1,3}(?:[.,]\d{3})+|\d+(?:[.,]\d+)?)\s*(juta|jt|ribu|rb|k|m|million|thousand|miliar|milyar|billion)?(?:an)?\b/g;
  let m;
  while((m=re.exec(t))){
    const after=t.slice(re.lastIndex),u=m[3];let ns=m[2],v;
    if(!u&&/^\s*(%|persen|hari|bulan|tahun|minggu|kali|x\b|orang|jam|menit|days?|months?|years?|weeks?|times|kg|km|pcs|porsi|bungkus|biji|buah)/.test(after))continue;
    if(u){ns=/^\d{1,3}(\.\d{3}){2,}$/.test(ns)?ns.replace(/\./g,""):ns.replace(",",".");v=parseFloat(ns)*UN[u]}
    else if(/[.,]/.test(ns)){if(/^\d{1,3}([.,]\d{3})+$/.test(ns))v=parseInt(ns.replace(/[.,]/g,""),10);else continue}
    else v=parseInt(ns,10);
    if(!u&&!m[1]&&(v<1000||(v>=1990&&v<=2100)))continue;
    if(!(v>0))continue;
    sp.push({v:Math.round(v),s:m.index,e:re.lastIndex});
  }
  const tk=[];t.replace(/[a-z]+/g,(w,i)=>{tk.push({w,i});return w});
  for(let i=0;i<tk.length;){
    if(!WN.has(tk[i].w)){i++;continue}
    let j=i;while(j+1<tk.length&&WN.has(tk[j+1].w)&&/^\s+$/.test(t.slice(tk[j].i+tk[j].w.length,tk[j+1].i)))j++;
    const run=tk.slice(i,j+1).map(x=>x.w);
    if(run.some(w=>/^(ribu|juta|miliar|seribu|sejuta)$/.test(w))){
      const s=tk[i].i,e=tk[j].i+tk[j].w.length;
      if(!sp.some(x=>x.s<e&&s<x.e))sp.push({v:Math.round(wordsVal(run)),s,e});
    }
    i=j+1;
  }
  sp.sort((a,b)=>a.s-b.s);
  let clean=t;for(let i=sp.length-1;i>=0;i--)clean=clean.slice(0,sp[i].s)+" "+clean.slice(sp[i].e);
  return {list:sp.map(x=>x.v),clean:clean.replace(/\brp\.?\b/g," ").replace(/\s+/g," ").trim()};
}

/* ---------- tanggal ---------- */
const MON={januari:0,jan:0,january:0,februari:1,feb:1,february:1,maret:2,mar:2,march:2,april:3,apr:3,mei:4,may:4,juni:5,jun:5,june:5,juli:6,jul:6,july:6,agustus:7,agu:7,agt:7,agus:7,aug:7,august:7,september:8,sep:8,sept:8,oktober:9,okt:9,oct:9,october:9,november:10,nov:10,desember:11,des:11,dec:11,december:11};
const MONRE="(januari|january|februari|february|maret|march|april|mei|may|juni|june|juli|july|agustus|august|september|oktober|october|november|desember|december|jan|feb|mar|apr|jun|jul|agu|agt|aug|sept|sep|okt|oct|nov|des|dec)";
const MFULL=/^(januari|january|februari|february|maret|march|april|mei|may|juni|june|juli|july|agustus|august|september|oktober|october|november|desember|december)$/;
const MID=["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"];
const MEN=["January","February","March","April","May","June","July","August","September","October","November","December"];
const mname=i=>(en()?MEN:MID)[i];
const WD={senin:1,monday:1,selasa:2,tuesday:2,rabu:3,wednesday:3,kamis:4,thursday:4,jumat:5,friday:5,sabtu:6,saturday:6,minggu:0,sunday:0};
function parseDate(t){
  let m,d=null,rest=t;
  const cut=re=>{const x=rest.match(re);if(x)rest=rest.replace(x[0]," ");return x};
  if((m=cut(/\b(\d{4})-(\d{2})-(\d{2})\b/)))d=m[0].trim();
  else if(cut(/\b(kemarin lusa|lusa kemarin|day before yesterday)\b/))d=iso(addD(base(),-2));
  else if(cut(/\b(kemarin|semalam|yesterday)\b/))d=iso(addD(base(),-1));
  else if((m=cut(/\b(\d{1,2})\s*(hari|days?)\s*(yang\s*)?(lalu|ago)\b/)))d=iso(addD(base(),-parseInt(m[1],10)));
  else if(cut(/\b(seminggu lalu|minggu lalu|last week|a week ago)\b/))d=iso(addD(base(),-7));
  else if(cut(/\b(hari ini|today|tadi pagi|tadi siang|tadi sore|tadi malam|barusan|tadi|pagi ini|siang ini|sore ini|malam ini)\b/))d=iso(base());
  else if((m=cut(/\b(?:hari\s+)?(senin|selasa|rabu|kamis|jumat|sabtu|monday|tuesday|wednesday|thursday|friday|saturday|sunday)\s*(kemarin|lalu|ini|last)?\b/))||(m=cut(/\bhari\s+(minggu)\s*(kemarin|lalu|ini)?\b/))){
    let diff=(base().getDay()-WD[m[1]]+7)%7;if(diff===0&&m[2]&&m[2]!=="ini")diff=7;
    d=iso(addD(base(),-diff));
  }
  else if((m=cut(new RegExp("\\b(?:tanggal|tgl|on the)\\s*(\\d{1,2})(?:\\s*"+MONRE+")?(?:\\s*(\\d{4}))?\\b")))){
    const day=parseInt(m[1],10);let y=base().getFullYear(),mo=base().getMonth();
    if(m[2]){mo=MON[m[2]];if(m[3])y=+m[3];else if(new Date(y,mo,day)>base())y--}
    else if(day>base().getDate()){mo--;if(mo<0){mo=11;y--}}
    if(day>=1&&day<=31)d=iso(new Date(y,mo,day));
  }
  else if((m=cut(new RegExp("\\b(\\d{1,2})\\s*"+MONRE+"(?:\\s*(\\d{4}))?\\b")))){
    const day=parseInt(m[1],10);let y=base().getFullYear();const mo=MON[m[2]];
    if(m[3])y=+m[3];else if(new Date(y,mo,day)>base())y--;
    if(day>=1&&day<=31)d=iso(new Date(y,mo,day));
  }
  return {date:d,rest:rest.replace(/\s+/g," ").trim()};
}
/* tenggat di masa depan, "" jika tidak disebut */
function parseFuture(t){
  let m,d="",rest=t;
  const cut=re=>{const x=rest.match(re);if(x)rest=rest.replace(x[0]," ");return x};
  const b=base(),addM=n=>iso(new Date(b.getFullYear(),b.getMonth()+n,b.getDate()));
  if((m=cut(/\b(\d{4})-(\d{2})-(\d{2})\b/)))d=m[0].trim();
  else if((m=cut(/\b(?:dalam|in|selama)?\s*(\d{1,3})\s*(bulan|months?|minggu|weeks?|tahun|years?|hari|days?)\s*(?:lagi|ke depan|from now)?\b/))&&/lagi|dalam|in |ke depan|from now/.test(m[0])){
    const n=parseInt(m[1],10),u=m[2][0];
    d=u==="b"||u==="m"&&/^mo/.test(m[2])?addM(n):u==="t"||u==="y"?addM(n*12):u==="m"||u==="w"?iso(addD(b,n*7)):iso(addD(b,n));
  }
  else if(cut(/\b(akhir tahun|end of (the )?year|tutup tahun)\b/))d=iso(new Date(b.getFullYear(),11,31));
  else if(cut(/\b(akhir bulan|end of (the )?month)\b/))d=iso(new Date(b.getFullYear(),b.getMonth()+1,0));
  else if(cut(/\b(bulan depan|next month)\b/))d=iso(new Date(b.getFullYear(),b.getMonth()+2,0));
  else if((m=cut(new RegExp("\\b(?:sampai|hingga|sebelum|by|until|before|di|in|pada)?\\s*(?:bulan\\s+)?"+MONRE+"(?:\\s*(\\d{4}|tahun depan|next year))?\\b")))&&(MFULL.test(m[1])||/bulan|sampai|hingga|sebelum|by|until|before|in/.test(m[0]))){
    let y=/^\d{4}$/.test(m[2]||"")?+m[2]:b.getFullYear();const mo=MON[m[1]];
    if(/depan|next/.test(m[2]||""))y++;else if(!m[2]&&new Date(y,mo+1,0)<b)y++;
    d=iso(new Date(y,mo+1,0));
  }
  if(!d&&cut(/\b(tahun depan|next year)\b/))d=iso(new Date(b.getFullYear()+1,11,31));
  return {deadline:d,rest:rest.replace(/\b(sampai|hingga|sebelum|dalam|by|until|before|tenggat|deadline)\b/g," ").replace(/\s+/g," ").trim()};
}
/* periode untuk pertanyaan */
function monthP(y,mo,id,e){const d=new Date(y,mo,1);return {from:iso(d),to:iso(new Date(y,mo+1,0)),id:id||mname(d.getMonth())+" "+d.getFullYear(),en:e||MEN[d.getMonth()]+" "+d.getFullYear(),kind:"month",y:d.getFullYear(),m:d.getMonth()}}
const P0=()=>monthP(now.getFullYear(),now.getMonth(),"bulan ini","this month");
function parsePeriod(t){
  const b=base(),y=b.getFullYear(),mo=b.getMonth();let m;
  const mon=(b.getDay()+6)%7;
  if(/\b(hari ini|today|tadi|barusan)\b/.test(t))return {from:iso(b),to:iso(b),id:"hari ini",en:"today",kind:"day"};
  if(/\b(kemarin|semalam|yesterday)\b/.test(t)){const d=iso(addD(b,-1));return {from:d,to:d,id:"kemarin",en:"yesterday",kind:"day"}}
  if(/\b(minggu ini|pekan ini|this week)\b/.test(t))return {from:iso(addD(b,-mon)),to:iso(b),id:"minggu ini",en:"this week",kind:"range"};
  if(/\b(minggu lalu|pekan lalu|last week)\b/.test(t)){const s=addD(b,-mon-7);return {from:iso(s),to:iso(addD(s,6)),id:"minggu lalu",en:"last week",kind:"range"}}
  if((m=t.match(/\b(\d{1,3})\s*(?:hari|days?)\s*(?:terakhir|belakangan|last|past)\b/))||(m=t.match(/\b(?:last|past)\s*(\d{1,3})\s*days?\b/))){const n=Math.max(1,+m[1]);return {from:iso(addD(b,-n+1)),to:iso(b),id:n+" hari terakhir",en:"last "+n+" days",kind:"range"}}
  if(/\b(bulan lalu|last month|bulan kemarin)\b/.test(t))return monthP(y,mo-1,"bulan lalu","last month");
  if(/\b(bulan ini|this month)\b/.test(t))return P0();
  if(/\b(tahun lalu|last year)\b/.test(t))return {from:(y-1)+"-01-01",to:(y-1)+"-12-31",id:"tahun lalu",en:"last year",kind:"year"};
  if(/\b(tahun ini|this year|setahun terakhir)\b/.test(t))return {from:y+"-01-01",to:y+"-12-31",id:"tahun ini",en:"this year",kind:"year"};
  if(/\b(semua|sejauh ini|keseluruhan|all time|selama ini|sampai sekarang|overall|sepanjang)\b/.test(t))return {from:"0000-01-01",to:"9999-12-31",id:"sepanjang waktu",en:"all time",kind:"all"};
  if((m=t.match(new RegExp("\\b(?:bulan|in|di|pada)\\s+"+MONRE+"(?:\\s+(\\d{4}))?\\b")))||(m=t.match(new RegExp("\\b(januari|january|februari|february|maret|march|april|mei|juni|june|juli|july|agustus|august|september|oktober|october|november|desember|december)(?:\\s+(\\d{4}))?\\b")))){
    const mm=MON[m[1]];let yy=m[2]?+m[2]:y;if(!m[2]&&mm>mo)yy--;return monthP(yy,mm);
  }
  return null;
}
const pl=p=>en()?p.en:p.id;
function prevOf(p){
  if(p.kind==="month"){const q=monthP(p.y,p.m-1);if(p.y===now.getFullYear()&&p.m===now.getMonth()){q.id="bulan lalu";q.en="last month"}return q}
  if(p.kind==="all")return null;
  const f=new Date(p.from+"T00:00:00"),t=new Date(p.to+"T00:00:00"),n=Math.round((t-f)/864e5)+1;
  return {from:iso(addD(f,-n)),to:iso(addD(f,-1)),id:"periode sebelumnya",en:"the previous period",kind:"range"};
}

/* ---------- data ---------- */
function agg(from,to){
  const L=txs.filter(t=>t.date>=from&&t.date<=to),by={},byI={};let inc=0,exp=0;
  L.forEach(t=>{if(t.type==="income"){inc+=t.amount;byI[t.category]=(byI[t.category]||0)+t.amount}else{exp+=t.amount;by[t.category]=(by[t.category]||0)+t.amount}});
  return {L,inc,exp,bal:inc-exp,by,byI};
}
const short=a=>a>=1e6?String(+(a/1e6).toFixed(2)).replace(".",",")+" juta":Math.round(a/1e3)+"rb";
const top=o=>Object.entries(o).sort((a,b)=>b[1]-a[1]);
function pct(cur,prev){return prev>0?Math.round((cur-prev)/prev*100):null}
function deltaTxt(cur,prev,p){
  const q=prevOf(p);if(!q)return "";const v=pct(cur,prev);
  if(v===null||(cur===0&&prev===0))return "";
  const lbl=en()?q.en:q.id;
  if(v===0)return T(" (sama seperti "+lbl+")"," (same as "+lbl+")");
  return T(" ("+(v>0?"naik ":"turun ")+Math.abs(v)+"% dari "+lbl+")"," ("+(v>0?"up ":"down ")+Math.abs(v)+"% from "+lbl+")");
}
function daysIn(p){
  const f=new Date(p.from+"T00:00:00"),e=new Date(Math.min(new Date(p.to+"T00:00:00"),base()));
  return Math.max(1,Math.round((e-f)/864e5)+1);
}
const dayLabel=d=>gDate(d);
const monthUsed=(cat,extra)=>(agg(P0().from,P0().to).by[cat]||0)+(extra||0);
function budNote(cat,amt){
  const b=buds.find(x=>x.category===cat);if(!b)return "";
  const left=b.limit-monthUsed(cat,amt);
  return left>=0?T(" Budget "+cat+" tinggal "+rp(left)+"."," "+cat+" budget would have "+rp(left)+" left.")
    :T(" Awas, ini melewati budget "+cat+" sebesar "+rp(-left)+"."," Heads up: this goes "+rp(-left)+" over your "+cat+" budget.");
}

/* ---------- kategori ---------- */
const KW={
  expense:{
    Makanan:/\b(makan|makanan|minum|kopi|kafe|cafe|nasi|mie|mi ayam|bakso|sate|soto|gofood|grabfood|shopeefood|jajan|jajanan|snack|boba|teh|kue|roti|resto|restoran|warung|warteg|sarapan|lunch|dinner|brunch|breakfast|food|coffee|eat|ngopi|geprek|burger|pizza|seblak|martabak|galon|groceries)\b/,
    Transportasi:/\b(ojek|ojol|grab|gojek|maxim|bensin|pertamax|pertalite|solar|bbm|parkir|tol|bus|transjakarta|krl|mrt|lrt|kereta|taksi|taxi|angkot|pesawat|uber|servis|service motor|ongkos|fuel|gas|transport|etoll|e-toll)\b/,
    Belanja:/\b(belanja|beli|baju|sepatu|tas|shopee|tokopedia|tokped|lazada|tiktok shop|indomaret|alfamart|supermarket|skincare|elektronik|kado|hadiah|celana|jaket|shopping|clothes|shoes|gadget|hp|laptop)\b/,
    Tagihan:/\b(listrik|token|wifi|indihome|internet|pulsa|kuota|paket data|pdam|air|tagihan|cicilan|kredit|sewa|kos|kost|kontrakan|asuransi|pajak|bill|rent|utilities|electricity|insurance|tax)\b/,
    Hiburan:/\b(nonton|film|bioskop|game|steam|netflix|spotify|youtube premium|konser|karaoke|liburan|wisata|hobi|topup|top up game|hiburan|movie|concert|vacation|trip|disney|vidio|joget)\b/,
    Kesehatan:/\b(obat|dokter|apotek|rumah sakit|rs|klinik|vitamin|gym|medical|bpjs|check up|checkup|terapi|dentist|dokter gigi|health|pharmacy|doctor|fitness)\b/
  },
  income:{
    Gaji:/\b(gaji|gajian|salary|payday|upah|wage|paycheck)\b/,
    Bonus:/\b(bonus|thr|komisi|insentif|incentive|commission|hadiah uang|cashback)\b/
  }
};
function learnCat(note){
  const ws=words(note).filter(w=>w.length>=3);if(!ws.length)return null;const cnt={};
  txs.forEach(t=>{if(t.type!=="expense"||!t.note)return;const n=t.note.toLowerCase();ws.forEach(w=>{if(n.includes(w))cnt[t.category]=(cnt[t.category]||0)+1})});
  const e=top(cnt)[0];return e&&e[1]>=1?e[0]:null;
}
function detectCat(t,type,note){
  const ct=CATS[type];
  for(const c of ct){const n=c[0].toLowerCase();if(n!=="lainnya"&&new RegExp("\\b"+n+"\\b").test(t))return c[0]}
  for(const k in KW[type])if(KW[type][k].test(t))return k;
  const ws=words(t).filter(w=>w.length>=4);
  for(const k in KW[type]){const src=KW[type][k].source;const alts=src.replace(/^\\b\(|\)\\b$/g,"").split("|");
    for(const w of ws)if(w.length>=5&&alts.some(a=>a.length>=5&&!/[\\ ]/.test(a)&&lev(a,w)<=1))return k}
  if(type==="expense"&&note){const l=learnCat(note);if(l)return l}
  return null;
}
function findNamed(t,list,key){
  const ws=words(t),SKIP=["beli","untuk","buat","goal","target","dana","baru","aset","asset"];let best=null,bs=0;
  list.forEach(x=>{
    const n=String(key(x)).toLowerCase();let s=0;
    if(n&&t.includes(n))s=10+n.length;
    else n.split(/[^a-z0-9]+/).filter(w=>w.length>=3&&!SKIP.includes(w)).forEach(w=>{
      if(ws.includes(w))s+=3;else if(w.length>=5&&ws.some(x2=>lev(x2,w)<=1))s+=2;
    });
    if(s>bs){bs=s;best=x}
  });
  return best;
}
const NOTESTOP=/\b(catat|catatin|catet|catetin|tambah|tambahin|tambahkan|bayar|bayarin|beli|beliin|habis|keluar|pengeluaran|pemasukan|untuk|buat|tadi|barusan|aku|saya|gue|gw|udah|sudah|baru|sebesar|sebanyak|senilai|seharga|harga|harganya|rupiah|idr|di|ke|dari|dengan|sekitar|kira|sama|yang|nih|dong|deh|ya|tolong|please|pls|plis|log|record|add|spent|paid|pay|bought|buy|on|for|the|a|an|i|my|today|got|received|earned|dapet|dapat|terima|diterima|masuk|income|total|cuma|hanya|aja|saja|lagi|tuh|kok|sih|nya|pakai|pake|isi|tidak|bukan|jadi|sebagai|kategori|category)\b/g;
const mkNote=s=>cap(s.replace(NOTESTOP," ").replace(/[^a-z0-9 ]/g," ").replace(/\s+/g," ").trim().slice(0,40));
const EXPV=/\b(bayar|bayarin|beli|beliin|habis|keluar|jajan|spent|bought|paid|belanja|top ?up|isi|buat beli)\b/;
const INCW=/\b(gaji|gajian|salary|bonus|thr|komisi|insentif|dapet|dapat|terima|diterima|masuk|pemasukan|income|received|earned|dibayar|cashback|refund|jual|dijual|sold|payday|dikasih|dikirim|transferan|upah|got paid)\b/;
const isIncome=t=>/\b(pemasukan|income|gaji|gajian|salary|bonus|thr|komisi|payday|received|earned|refund|cashback|got paid)\b/.test(t)||(INCW.test(t)&&!EXPV.test(t));
const QW=/\b(berapa|apa|apakah|kapan|bagaimana|dimana|kemana|siapa|mana|how|what|when|where|which|why|who|bisa|boleh|cukup|mampu|can|could|should|is|are|do|does|did)\b/;

/* ---------- pembuat aksi transaksi ---------- */
function txActions(c){
  const date=c.date||today();
  let segs=[c.rest];
  const parts=c.rest.split(/\s*(?:,(?!\d)|;|\n|\+|\bdan\b|\bsama\b|\bterus\b|\blalu\b|\bplus\b|\band\b)\s*/).filter(Boolean);
  if(parts.length>1&&parts.filter(p=>money(p).list.length).length>=2)segs=parts;
  const out=[];
  segs.forEach(sg=>{
    const mm=money(sg);if(!mm.list.length)return;
    const inc=isIncome(sg),type=inc?"income":"expense";
    const note=mkNote(mm.clean.replace(/\b(rp)\b/g," "));
    const cat=detectCat(sg,type,note)||"Lainnya";
    out.push({type:"add_tx",tx_type:type,amount:mm.list[0],category:cat,date,note:inc&&/^(gaji|bonus|thr|salary)$/i.test(note)?"":note});
  });
  return out.slice(0,5);
}
function txReply(acts){
  if(acts.length>1){
    const tot=acts.reduce((s,a)=>s+(a.tx_type==="income"?a.amount:-a.amount),0);
    return T("Dapat "+acts.length+" transaksi. Cek dulu ya, lalu ketuk Jalankan.","Got "+acts.length+" transactions. Check them, then tap Run.")+(tot<0?T(" Total keluar "+rp(-tot)+"."," Net out "+rp(-tot)+"."):"");
  }
  const a=acts[0];
  if(a.tx_type==="income")return T("Mantap, ada pemasukan. Ketuk Jalankan kalau sudah benar.","Nice, income noted. Tap Run if it looks right.");
  return pick([T("Oke, ini yang akan kucatat.","Okay, here\u2019s what I\u2019ll log."),T("Siap, kucatat ya.","Got it, logging that."),T("Beres, tinggal konfirmasi.","Done, just confirm.")])+budNote(a.category,a.amount);
}

/* ---------- jawaban pertanyaan ---------- */
const Q={
  bal(p){
    const a=agg(p.from,p.to);mem.last={k:"bal",p};
    if(!a.L.length)return R(T("Belum ada transaksi "+pl(p)+".","No transactions "+pl(p)+" yet."));
    let r=T("Saldo "+pl(p)+": "+rp(a.bal)+" (masuk "+rp(a.inc)+", keluar "+rp(a.exp)+").","Balance "+pl(p)+": "+rp(a.bal)+" (in "+rp(a.inc)+", out "+rp(a.exp)+").");
    if(p.kind==="month"&&p.m===now.getMonth()&&p.y===now.getFullYear()&&a.bal>0){const dim=new Date(p.y,p.m+1,0).getDate(),left=dim-now.getDate()+1;r+=T(" Kalau dibagi sisa "+left+" hari, kira-kira "+rp(Math.floor(a.bal/left))+" per hari."," Spread over the remaining "+left+" days that\u2019s about "+rp(Math.floor(a.bal/left))+" a day.")}
    if(a.bal<0)r+=T(" Pengeluaranmu lebih besar dari pemasukan, rem dulu ya."," You\u2019re spending more than you earn, ease off a bit.");
    return R(r);
  },
  spend(p,cat){
    const a=agg(p.from,p.to);mem.last={k:"spend",p,cat};const pv=prevOf(p),b=pv?agg(pv.from,pv.to):null;
    if(cat){
      const v=a.by[cat]||0,n=a.L.filter(t=>t.type==="expense"&&t.category===cat).length;
      if(!v)return R(T("Belum ada pengeluaran "+cat+" "+pl(p)+".","No "+cat+" spending "+pl(p)+"."));
      const sh=a.exp?Math.round(v/a.exp*100):0,bd=buds.find(x=>x.category===cat);
      return R(T("Pengeluaran "+cat+" "+pl(p)+": "+rp(v)+" ("+n+" transaksi, "+sh+"% dari total)"+(b?deltaTxt(v,b.by[cat]||0,p):"")+".",cat+" spending "+pl(p)+": "+rp(v)+" ("+n+" transactions, "+sh+"% of total)"+(b?deltaTxt(v,b.by[cat]||0,p):"")+".")+(bd?T(" Budget "+rp(bd.limit)+", terpakai "+Math.round(v/bd.limit*100)+"%."," Budget "+rp(bd.limit)+", "+Math.round(v/bd.limit*100)+"% used."):""));
    }
    if(!a.exp)return R(T("Belum ada pengeluaran "+pl(p)+".","No spending "+pl(p)+"."));
    const t1=top(a.by)[0];
    return R(T("Pengeluaran "+pl(p)+": "+rp(a.exp)+" dari "+a.L.filter(t=>t.type==="expense").length+" transaksi"+(b?deltaTxt(a.exp,b.exp,p):"")+". Terbesar: "+t1[0]+" ("+rp(t1[1])+").","Spending "+pl(p)+": "+rp(a.exp)+" across "+a.L.filter(t=>t.type==="expense").length+" transactions"+(b?deltaTxt(a.exp,b.exp,p):"")+". Biggest: "+t1[0]+" ("+rp(t1[1])+")."));
  },
  income(p){
    const a=agg(p.from,p.to);mem.last={k:"income",p};const pv=prevOf(p),b=pv?agg(pv.from,pv.to):null;
    if(!a.inc)return R(T("Belum ada pemasukan "+pl(p)+".","No income "+pl(p)+"."));
    const s=top(a.byI).map(e=>e[0]+" "+rp(e[1])).join(", ");
    return R(T("Pemasukan "+pl(p)+": "+rp(a.inc)+(b?deltaTxt(a.inc,b.inc,p):"")+". Sumber: "+s+".","Income "+pl(p)+": "+rp(a.inc)+(b?deltaTxt(a.inc,b.inc,p):"")+". Sources: "+s+"."));
  },
  top(p){
    const a=agg(p.from,p.to);mem.last={k:"top",p};
    if(!a.exp)return R(T("Belum ada pengeluaran "+pl(p)+".","No spending "+pl(p)+"."));
    const r=top(a.by),l=r.slice(0,3).map(e=>e[0]+" "+rp(e[1])+" ("+Math.round(e[1]/a.exp*100)+"%)").join(", ");
    let x=T("Paling banyak "+pl(p)+": "+l+".","Top categories "+pl(p)+": "+l+".");
    if(r[0][1]/a.exp>.4)x+=T(" "+r[0][0]+" makan porsi besar, mungkin bisa dipangkas."," "+r[0][0]+" takes a big share, worth a look.");
    return R(x);
  },
  biggest(p){
    const a=agg(p.from,p.to);mem.last={k:"biggest",p};const e=a.L.filter(t=>t.type==="expense").sort((x,y)=>y.amount-x.amount)[0];
    if(!e)return R(T("Belum ada pengeluaran "+pl(p)+".","No spending "+pl(p)+"."));
    return R(T("Pengeluaran tunggal terbesar "+pl(p)+": "+rp(e.amount)+" untuk "+e.category+(e.note?" ("+e.note+")":"")+" pada "+gDate(e.date)+".","Largest single expense "+pl(p)+": "+rp(e.amount)+" on "+e.category+(e.note?" ("+e.note+")":"")+", "+gDate(e.date)+"."));
  },
  avg(p){
    const a=agg(p.from,p.to);mem.last={k:"avg",p};const n=daysIn(p);
    if(!a.exp)return R(T("Belum ada pengeluaran "+pl(p)+".","No spending "+pl(p)+"."));
    return R(T("Rata-rata pengeluaran "+pl(p)+": "+rp(Math.round(a.exp/n))+" per hari (selama "+n+" hari).","Average spending "+pl(p)+": "+rp(Math.round(a.exp/n))+" a day over "+n+" days."));
  },
  compare(p){
    p=p||P0();const pv=prevOf(p);mem.last={k:"compare",p};
    if(!pv)return R(T("Perbandingan butuh periode yang jelas, misalnya bulan ini.","Comparison needs a clear period, like this month."));
    const a=agg(p.from,p.to),b=agg(pv.from,pv.to);
    if(!a.exp&&!b.exp)return R(T("Belum ada pengeluaran di kedua periode.","No spending in either period yet."));
    const ch=[];new Set([...Object.keys(a.by),...Object.keys(b.by)]).forEach(k=>ch.push([k,(a.by[k]||0)-(b.by[k]||0)]));
    ch.sort((x,y)=>Math.abs(y[1])-Math.abs(x[1]));const m=ch[0];
    const diff=a.exp-b.exp;
    return R(T("Pengeluaran "+pl(p)+" "+rp(a.exp)+" vs "+pl(pv)+" "+rp(b.exp)+": "+(diff>=0?"naik ":"turun ")+rp(Math.abs(diff))+". Perubahan terbesar di "+m[0]+" ("+(m[1]>=0?"+":"-")+rp(Math.abs(m[1]))+").",
      "Spending "+pl(p)+" "+rp(a.exp)+" vs "+pl(pv)+" "+rp(b.exp)+": "+(diff>=0?"up ":"down ")+rp(Math.abs(diff))+". Biggest change in "+m[0]+" ("+(m[1]>=0?"+":"-")+rp(Math.abs(m[1]))+")."));
  },
  forecast(){
    const p=P0(),a=agg(p.from,p.to),n=now.getDate(),dim=new Date(p.y,p.m+1,0).getDate();mem.last={k:"forecast",p};
    if(!a.exp)return R(T("Belum cukup data bulan ini untuk memperkirakan.","Not enough data this month to estimate yet."));
    const perDay=a.exp/n,proj=Math.round(perDay*dim);
    let r=T("Laju pengeluaranmu "+rp(Math.round(perDay))+" per hari. Kalau tetap begini, akhir bulan totalnya sekitar "+rp(proj)+".","You\u2019re spending about "+rp(Math.round(perDay))+" a day. At this pace the month ends near "+rp(proj)+".");
    if(a.inc>0)r+=proj>a.inc?T(" Itu melebihi pemasukan ("+rp(a.inc)+"), kurangi sekitar "+rp(Math.ceil((proj-a.inc)/(dim-n||1)))+" per hari."," That exceeds income ("+rp(a.inc)+"); trim about "+rp(Math.ceil((proj-a.inc)/(dim-n||1)))+" a day."):T(" Masih di bawah pemasukan, sisa sekitar "+rp(a.inc-proj)+"."," Still under income, leaving about "+rp(a.inc-proj)+".");
    return R(r);
  },
  last(n){
    const L=[...txs].sort((x,y)=>y.date.localeCompare(x.date)).slice(0,n||5);
    if(!L.length)return R(T("Belum ada transaksi.","No transactions yet."));
    return R(T("Transaksi terakhir:\n","Latest transactions:\n")+L.map(t=>"\u2022 "+gDate(t.date)+" \u00b7 "+(t.type==="income"?"+":"-")+rp(t.amount)+" \u00b7 "+t.category+(t.note?" \u00b7 "+t.note:"")).join("\n"));
  },
  budget(cat){
    if(!buds.length)return R(T("Belum ada budget. Coba: \u201cbudget makan 1,5 juta\u201d.","No budgets yet. Try: \u201cbudget food 1.5m\u201d."));
    const a=agg(P0().from,P0().to),list=cat?buds.filter(b=>b.category===cat):buds;
    if(!list.length)return R(T("Belum ada budget untuk "+cat+".","No budget for "+cat+" yet."));
    const dim=new Date(now.getFullYear(),now.getMonth()+1,0).getDate(),left=dim-now.getDate()+1;
    const rows=list.map(b=>{
      const u=a.by[b.category]||0,s=b.limit-u;
      const tail=s>=0?T("sisa ","left ")+rp(s)+(s>0?" ("+rp(Math.floor(s/left))+T("/hari)","/day)"):""):T("lewat ","over ")+rp(-s);
      return "\u2022 "+b.category+": "+rp(u)+" / "+rp(b.limit)+" \u00b7 "+tail;
    });
    const over=list.filter(b=>(a.by[b.category]||0)>b.limit).length;
    return R((over?T("Ada "+over+" budget yang terlewat.\n","Heads up, "+over+" budget(s) exceeded.\n"):T("Budget bulan ini:\n","Budgets this month:\n"))+rows.join("\n"));
  },
  goals(g){
    if(!goals.length)return R(T("Belum ada goal. Coba: \u201cbuat goal laptop 10 juta sampai desember\u201d.","No goals yet. Try: \u201ccreate goal laptop 10m by december\u201d."));
    const list=g?[g]:goals;const rows=list.map(x=>{
      const s=gSaved(x),rem=Math.max(0,x.target-s),pc=Math.round(s/x.target*100);
      let eta="";
      if(rem===0)eta=T(" \u00b7 tercapai!"," \u00b7 reached!");
      else{
        const dep=(x.dep||[]).slice().sort((a,b)=>a.d.localeCompare(b.d));
        if(dep.length){const first=new Date(dep[0].d+"T00:00:00"),mo=Math.max(1,(base()-first)/(30*864e5)),pace=s/mo;if(pace>0){const m=Math.ceil(rem/pace);eta=T(" \u00b7 laju sekarang tercapai ~"+m+" bulan lagi"," \u00b7 at this pace ~"+m+" months to go")}}
        if(x.deadline){const ml=Math.max(1,Math.round((new Date(x.deadline+"T00:00:00")-base())/(30*864e5)));eta+=T(" \u00b7 perlu "+rp(Math.ceil(rem/ml))+"/bulan sampai "+gDate(x.deadline)," \u00b7 needs "+rp(Math.ceil(rem/ml))+"/month until "+gDate(x.deadline))}
      }
      return "\u2022 "+x.name+": "+pc+"% ("+rp(s)+" / "+rp(x.target)+")"+eta;
    });
    return R((g?"":T("Progres goal-mu:\n","Your goals:\n"))+rows.join("\n"));
  },
  assets(){
    if(!assets.length)return R(T("Belum ada aset tercatat.","No assets recorded yet."));
    const tot=assets.reduce((s,a)=>s+a.value,0),by={};assets.forEach(a=>by[a.type]=(by[a.type]||0)+a.value);
    const l=top(by).slice(0,3).map(e=>e[0]+" "+rp(e[1])+" ("+Math.round(e[1]/tot*100)+"%)").join(", ");
    const big=[...assets].sort((a,b)=>b.value-a.value)[0];
    return R(T("Total asetmu "+rp(tot)+". Komposisi: "+l+". Terbesar: "+big.name+" ("+rp(big.value)+").","Total assets "+rp(tot)+". Mix: "+l+". Largest: "+big.name+" ("+rp(big.value)+")."));
  },
  overview(){
    const p=P0(),a=agg(p.from,p.to);mem.last={k:"overview",p};
    if(!a.L.length)return R(T("Belum ada transaksi bulan ini. Catat satu dulu, misalnya \u201cmakan siang 35 ribu\u201d, nanti aku bisa merangkum.","Nothing logged this month yet. Add one, like \u201clunch 35k\u201d, and I can summarize."));
    const lines=[T("Bulan ini: masuk "+rp(a.inc)+", keluar "+rp(a.exp)+", saldo "+rp(a.bal)+".","This month: in "+rp(a.inc)+", out "+rp(a.exp)+", balance "+rp(a.bal)+".")];
    const t1=top(a.by)[0];if(t1)lines.push(T("Terbesar: "+t1[0]+" ("+rp(t1[1])+").","Biggest: "+t1[0]+" ("+rp(t1[1])+")."));
    const over=buds.filter(b=>(a.by[b.category]||0)>b.limit*0.9);if(over.length)lines.push(T("Budget hampir/sudah habis: "+over.map(b=>b.category).join(", ")+".","Budget nearly/fully used: "+over.map(b=>b.category).join(", ")+"."));
    const gs=goals.filter(g=>gSaved(g)<g.target&&g.deadline).sort((x,y)=>x.deadline.localeCompare(y.deadline))[0];
    if(gs)lines.push(T("Goal terdekat: "+gs.name+" ("+Math.round(gSaved(gs)/gs.target*100)+"%, tenggat "+gDate(gs.deadline)+").","Next goal: "+gs.name+" ("+Math.round(gSaved(gs)/gs.target*100)+"%, due "+gDate(gs.deadline)+")."));
    return R(lines.join("\n"));
  },
  advice(){
    const p=P0(),a=agg(p.from,p.to),pv=agg(prevOf(p).from,prevOf(p).to),tips=[];
    if(!a.L.length)return R(T("Belum ada data bulan ini untuk dianalisis. Catat pemasukan dan pengeluaranmu dulu, nanti aku kasih saran yang spesifik.","No data this month to analyze yet. Log your income and spending first and I\u2019ll give specific advice."));
    const n=now.getDate(),dim=new Date(p.y,p.m+1,0).getDate();
    if(a.inc>0){
      const sr=(a.inc-a.exp)/a.inc;
      if(sr<0)tips.push([5,T("Pengeluaran sudah melewati pemasukan sebesar "+rp(-a.bal)+". Tahan dulu pos keinginan seperti Belanja dan Hiburan.","Spending already exceeds income by "+rp(-a.bal)+". Pause wants like Shopping and Entertainment for now.")]);
      else if(sr<.2)tips.push([3,T("Kamu baru menyisihkan "+Math.round(sr*100)+"% dari pemasukan. Targetkan 20%, itu sekitar "+rp(Math.round(a.inc*.2))+" bulan ini.","You\u2019re keeping "+Math.round(sr*100)+"% of income. Aim for 20%, about "+rp(Math.round(a.inc*.2))+" this month.")]);
      else tips.push([0,T("Tingkat tabunganmu "+Math.round(sr*100)+"% bulan ini, sudah bagus. Pertimbangkan setor ke goal.","Your savings rate is "+Math.round(sr*100)+"% this month, nice. Consider moving it into a goal.")]);
      if(n>=5){const proj=a.exp/n*dim;if(proj>a.inc&&a.exp<=a.inc)tips.push([4,T("Dengan laju sekarang, pengeluaran akhir bulan sekitar "+rp(Math.round(proj))+", melebihi pemasukan. Kurangi sekitar "+rp(Math.ceil((proj-a.inc)/(dim-n||1)))+" per hari.","At this pace month-end spending is ~"+rp(Math.round(proj))+", above income. Trim about "+rp(Math.ceil((proj-a.inc)/(dim-n||1)))+" a day.")])}
    }
    const t1=top(a.by)[0];if(t1&&a.exp&&t1[1]/a.exp>.4&&Object.keys(a.by).length>1)tips.push([2,T(t1[0]+" menyedot "+Math.round(t1[1]/a.exp*100)+"% pengeluaran. Pasang budget di situ supaya terkontrol.",t1[0]+" takes "+Math.round(t1[1]/a.exp*100)+"% of spending. Set a budget there to keep it in check.")]);
    Object.keys(a.by).forEach(k=>{const old=pv.by[k]||0,d=a.by[k]-old;if(old>0&&d>=50000&&d/old>.3&&n>=10)tips.push([2,T(k+" naik "+Math.round(d/old*100)+"% dari bulan lalu ("+rp(d)+" lebih banyak).",k+" is up "+Math.round(d/old*100)+"% from last month ("+rp(d)+" more).")])});
    buds.forEach(b=>{const u=a.by[b.category]||0;if(u>b.limit)tips.push([4,T("Budget "+b.category+" sudah lewat "+rp(u-b.limit)+".",b.category+" budget is over by "+rp(u-b.limit)+".")]);else if(u>b.limit*.8)tips.push([3,T("Budget "+b.category+" sudah terpakai "+Math.round(u/b.limit*100)+"%, sisa "+rp(b.limit-u)+".",b.category+" budget is "+Math.round(u/b.limit*100)+"% used, "+rp(b.limit-u)+" left.")])});
    const g=goals.filter(x=>gSaved(x)<x.target&&x.deadline).sort((x,y)=>x.deadline.localeCompare(y.deadline))[0];
    if(g){const ml=Math.max(1,Math.round((new Date(g.deadline+"T00:00:00")-base())/(30*864e5)));tips.push([1,T("Untuk goal "+g.name+", sisihkan sekitar "+rp(Math.ceil((g.target-gSaved(g))/ml))+" per bulan.","For goal "+g.name+", set aside about "+rp(Math.ceil((g.target-gSaved(g))/ml))+" a month.")])}
    tips.sort((x,y)=>y[0]-x[0]);const use=tips.slice(0,3);
    if(!use.length)return R(T("Keuanganmu bulan ini kelihatan sehat. Belum ada yang perlu dikhawatirkan.","Your finances look healthy this month. Nothing to worry about yet."));
    return R((use.length>1?T("Beberapa saran untukmu:\n","A few suggestions:\n")+use.map(x=>"\u2022 "+x[1]).join("\n"):use[0][1]));
  },
  afford(amt,cat,nm){
    const p=P0(),a=agg(p.from,p.to),dim=new Date(p.y,p.m+1,0).getDate(),left=dim-now.getDate()+1;
    if(!a.L.length)return R(T("Aku belum punya data bulan ini, jadi belum bisa menilai. Catat pemasukanmu dulu ya.","I don\u2019t have data for this month yet, so I can\u2019t judge. Log your income first."));
    const bal=a.bal,s=T("Harganya "+rp(amt)+". Saldo bulan ini "+rp(bal)+". ","It costs "+rp(amt)+". This month\u2019s balance is "+rp(bal)+". ");
    let v;
    if(bal<=0)v=T("Saldo sedang tidak positif, sebaiknya tunda dulu.","Your balance isn\u2019t positive right now, better wait.");
    else if(amt>bal)v=T("Belum cukup, kurang "+rp(amt-bal)+". Mau jadikan goal? Contoh: \u201cbuat goal "+(nm||"barang").toLowerCase()+" "+short(amt)+" sampai desember\u201d.","Not enough, short by "+rp(amt-bal)+". Want to make it a goal? Try: \u201ccreate goal "+(nm||"item").toLowerCase()+" "+short(amt)+" by december\u201d.");
    else if(amt>bal*.6)v=T("Cukup, tapi menghabiskan "+Math.round(amt/bal*100)+"% saldomu dan sisanya "+rp(bal-amt)+" untuk "+left+" hari. Agak mepet.","Affordable, but it uses "+Math.round(amt/bal*100)+"% of your balance, leaving "+rp(bal-amt)+" for "+left+" days. Tight.");
    else v=T("Aman, sisa saldo jadi "+rp(bal-amt)+" ("+rp(Math.floor((bal-amt)/left))+" per hari sampai akhir bulan).","Safe, you\u2019d have "+rp(bal-amt)+" left ("+rp(Math.floor((bal-amt)/left))+" a day until month-end).");
    return R(s+v+(cat?budNote(cat,amt):""));
  }
};

/* ---------- navigasi ---------- */
const NAV=[["home",/\b(dashboard|beranda|home|utama)\b/],["tx",/\b(transaksi|transactions?|riwayat transaksi)\b/],["sum",/\b(ringkasan|summary)\b/],["goals",/\b(goals?|target|tujuan)\b/],["assets",/\b(aset|asset|assets)\b/],["reports",/\b(laporan|reports?)\b/],["export",/\b(ekspor|export|unduh|download)\b/],["me",/\b(profil|profile|pengaturan|settings|akun)\b/]];
const NAVV=/^(buka|bukain|open|ke|go to|goto|lihat|liat|tampilkan|show|pindah|menuju|masuk ke|view|cek)\b/;

/* ---------- bantuan, basa-basi ---------- */
const HELP=()=>T("Ini yang bisa kubantu:\n\u2022 Catat: \u201cmakan 35rb, ojek 15rb kemarin\u201d, \u201cgajian 5 juta\u201d\n\u2022 Tanya: \u201csaldo?\u201d, \u201cboros di mana?\u201d, \u201cbulan ini vs bulan lalu\u201d, \u201ctotal kopi bulan ini\u201d\n\u2022 Goal & budget: \u201cbuat goal laptop 10 juta sampai desember\u201d, \u201csetor 200rb ke laptop\u201d, \u201cbudget makan 1,5jt\u201d\n\u2022 Aset: \u201cnilai emas jadi 10 juta\u201d\n\u2022 Saran: \u201cada saran hemat?\u201d, \u201cbisa beli hp 3 juta?\u201d\n\u2022 Buka halaman: \u201cbuka goals\u201d, \u201cmode gelap\u201d",
  "Here\u2019s what I can do:\n\u2022 Log: \u201clunch 35k, taxi 15k yesterday\u201d, \u201csalary 5m\u201d\n\u2022 Ask: \u201cbalance?\u201d, \u201cbiggest category?\u201d, \u201cthis month vs last month\u201d\n\u2022 Goals & budgets: \u201ccreate goal laptop 10m by december\u201d, \u201cdeposit 200k to laptop\u201d, \u201cbudget food 1.5m\u201d\n\u2022 Advice: \u201cany tips to save?\u201d, \u201ccan I afford a phone for 3m?\u201d\n\u2022 Navigate: \u201copen goals\u201d, \u201cdark mode\u201d");
function smalltalk(t,n){
  const h=new Date().getHours();
  if(n<=5&&/^(halo|hai|hi|hey|hello|helo|hallo|pagi|siang|sore|malam|selamat (pagi|siang|sore|malam)|woi|oy|bro|sis|assalamualaikum|salam|test|tes|p)\b/.test(t)){
    const p={from:iso(base()),to:iso(base())},a=agg(p.from,p.to);
    const when=h<11?T("Selamat pagi","Good morning"):h<15?T("Selamat siang","Good afternoon"):h<19?T("Selamat sore","Good evening"):T("Selamat malam","Good evening");
    const x=a.L.length?T("Hari ini kamu sudah mencatat "+a.L.length+" transaksi, pengeluaran "+rp(a.exp)+".","Today you\u2019ve logged "+a.L.length+" transactions, spending "+rp(a.exp)+"."):T("Belum ada catatan hari ini. Mau mulai catat?","Nothing logged today yet. Want to start?");
    return R(when+"! "+x);
  }
  if(/\b(terima kasih|makasih|thanks|thank you|thx|tengkyu|nuhun|mks|tq)\b/.test(t))return R(pick([T("Sama-sama! Kabari kalau ada yang mau dicatat.","You\u2019re welcome! Ping me when there\u2019s something to log."),T("Siap, senang membantu.","Happy to help.")]));
  if(/\b(siapa kamu|kamu siapa|who are you|nama kamu|namamu|kamu apa|what are you)\b/.test(t))return R(T("Aku STARC, asisten keuangan di Starsave. Otakku jalan langsung di perangkatmu, tanpa server, jadi datamu tidak keluar ke mana-mana.","I\u2019m STARC, the finance assistant inside Starsave. My brain runs right on your device, no server, so your data stays with you."));
  if(/\b(pakai ai|pake ai|pakai claude|pake claude|chatgpt|gpt|model apa|otak|ai apa|are you ai|powered)\b/.test(t))return R(T("Di mode ini aku memakai otak lokal buatan sendiri: aturan bahasa, kamus kategori, dan hitungan dari datamu. Kalau halaman dibuka di claude.ai, aku bisa pakai Claude untuk obrolan yang lebih bebas.","In this mode I use a built-in local brain: language rules, a category dictionary and math over your data. When opened in claude.ai I can use Claude for freer conversation."));
  if(/\b(apa kabar|bagaimana kabar|how are you|kabarmu)\b/.test(t))return R(T("Baik! Siap bantu urus uangmu. Ada yang mau dicatat atau dicek?","Doing great! Ready to help with your money. Anything to log or check?"));
  if(/\b(dadah|bye|sampai jumpa|see you|bubye|dah dulu)\b/.test(t))return R(T("Sampai jumpa! Jangan lupa catat pengeluaran hari ini.","See you! Don\u2019t forget to log today\u2019s spending."));
  if(/\b(lucu|jokes?|bercanda|lawak)\b/.test(t))return R(pick([T("Kenapa dompet suka stand-up? Karena isinya selalu tipis tapi bikin orang ketawa getir.","Why did the wallet do stand-up? It\u2019s always thin, but the jokes are gold."),T("Uang itu seperti sabun: makin sering dipegang, makin kecil.","Money is like soap: the more you handle it, the smaller it gets.")]));
  if(n<=2&&/^(oke|ok|okay|okey|sip|siap|mantap|keren|nice|good|bagus|oh|ooh|hmm|hm|wah|wow)\b/.test(t))return R(pick([T("Siap!","Got it!"),T("Sip. Ada lagi?","Cool. Anything else?")]));
  return null;
}

/* ---------- pending (pertanyaan lanjutan) ---------- */
function hPend(c){
  const pd=mem.pend;
  if(/^(batal|cancel|gak jadi|tidak jadi|tidak usah|nvm|nevermind|skip|lupakan|forget it|tidak)\b/.test(c.t)){mem.pend=null;return R(T("Oke, dibatalkan.","Okay, cancelled."))}
  const dp=parseDate(c.t),m=money(dp.rest);
  if(pd.kind==="amount"){
    let amt=m.list[0];
    if(!amt){const bare=c.t.match(/^\s*(?:rp\.?\s*)?(\d{1,3})\s*$/);if(bare)amt=parseInt(bare[1],10)*1000}
    if(!amt)return null;
    mem.pend=null;const a={type:"add_tx",tx_type:pd.type,amount:amt,category:pd.cat,date:dp.date||pd.date||today(),note:pd.note};
    return R(T("Oke, ini yang akan kucatat.","Okay, here\u2019s what I\u2019ll log.")+(a.tx_type==="expense"?budNote(a.category,a.amount):""),[a]);
  }
  if(pd.kind==="what"){
    if(m.list.length||QW.test(c.t)||NAVV.test(c.t)||/^(catat|catet|tambah|beli|bayar|add|log|record|buat|bikin|setor)\b/.test(c.t)||/\b(saldo|pengeluaran|pemasukan|budget|goal|aset|saran|ringkasan|laporan|transaksi|bantuan|help|halo|hai|terima kasih|makasih)\b/.test(c.t))return null;
    mem.pend=null;const inc=isIncome(c.t),type=inc?"income":"expense",note=mkNote(c.t);
    const cat=detectCat(c.t,type,note)||"Lainnya";
    const a={type:"add_tx",tx_type:type,amount:pd.amount,category:cat,date:pd.date||today(),note:inc&&/^(gaji|bonus|thr|salary)$/i.test(note)?"":note};
    return R(T("Oke, ini yang akan kucatat.","Okay, here\u2019s what I\u2019ll log.")+(a.tx_type==="expense"?budNote(a.category,a.amount):""),[a]);
  }
  if(pd.kind==="goalpick"){
    const g=findNamed(c.t,goals,x=>x.name)||(/^\d$/.test(c.t)?goals[+c.t-1]:null);
    if(!g)return null;mem.pend=null;
    return R(T("Siap, setor ke goal "+g.name+".","Okay, depositing to "+g.name+"."),[{type:"add_deposit",goal:g.name,amount:pd.amount}]);
  }
  if(pd.kind==="budgetcat"){
    const cat=detectCat(c.t,"expense","");if(!cat)return null;mem.pend=null;
    return R(T("Oke, budget "+cat+" "+rp(pd.limit)+" per bulan.","Okay, "+cat+" budget "+rp(pd.limit)+" a month."),[{type:"add_budget",category:cat,limit:pd.limit}]);
  }
  if(pd.kind==="goalname"){
    if(m.list.length||QW.test(c.t))return null;
    const nm=mkNote(c.t);if(!nm)return null;mem.pend=null;
    return R(T("Oke, goal baru siap dibuat.","Okay, new goal ready."),[{type:"add_goal",name:nm,target:pd.target,deadline:pd.deadline||""}]);
  }
  mem.pend=null;return null;
}

/* ---------- utama ---------- */
function brain(text){
  const raw=String(text||"").trim();
  const t0=norm(raw),n=words(t0).length,c={raw,t:t0};
  if(mem.pend){const r=hPend(c);if(r)return r;mem.pend=null}
  if(!t0)return R(HELP());

  /* perintah langsung */
  if(/\b(scan|scanner|pindai)\b|\bstruk\b|\breceipt\b/.test(t0)&&!/\b(berapa|total)\b/.test(t0))return R(T("Oke, aku buka scanner struk.","Okay, opening the receipt scanner."),[{type:"open_scanner"}]);
  if(/\b(mode|tema|theme)\s*(gelap|dark)\b|\b(dark|gelap)\s*(mode|theme)\b|\bgelapin\b/.test(t0))return R(T("Siap, mode gelap aktif.","Done, dark mode on."),[{type:"set_theme",theme:"dark"}]);
  if(/\b(mode|tema|theme)\s*(terang|cerah|light)\b|\b(light|terang)\s*(mode|theme)\b|\bterangin\b/.test(t0))return R(T("Siap, mode terang aktif.","Done, light mode on."),[{type:"set_theme",theme:"light"}]);
  if(/\b(tema|mode|theme)\s*(otomatis|auto|sistem|system)\b/.test(t0))return R(T("Oke, tema mengikuti sistem.","Okay, theme follows your system."),[{type:"set_theme",theme:"auto"}]);
  if(/\b(bahasa inggris|in english|english please|ganti.*english|switch to english)\b/.test(t0))return R("Switching to English.",[{type:"set_lang",lang:"en"}]);
  if(/\b(bahasa indonesia|ganti.*indonesia|switch to indonesian|indonesian please)\b/.test(t0))return R("Oke, ganti ke bahasa Indonesia.",[{type:"set_lang",lang:"id"}]);

  const st=smalltalk(t0,n);
  const dp=parseDate(t0);c.date=dp.date;c.rest=dp.rest;
  const mm=money(dp.rest),hasM=mm.list.length>0,isQ=QW.test(t0)||/\?\s*$/.test(raw);
  if(st&&!hasM)return st;
  if(/^(help|bantuan|tolong bantu|bisa apa|apa saja|kamu bisa apa|fitur|menu|what can you do|commands?|cara pakai|cara)\b/.test(t0)||/\b(bisa apa saja|apa yang bisa kamu|what can you)\b/.test(t0))return R(HELP());

  /* navigasi */
  if(NAVV.test(t0)){
    const nv=NAV.find(x=>x[1].test(t0)),rest=t0.replace(NAVV,"").replace(/\b(halaman|tab|menu|page|screen|bagian|ke|the|my|ku|saya|aku|dong|ya|deh|tolong)\b/g,"").replace(NAV.map(x=>x[1].source).join("|"),"");
    if(nv&&words(rest).filter(w=>!NAV.some(x=>x[1].test(w))).length<=1&&!hasM)return R(T("Oke, aku bukakan.","Sure, opening it."),[{type:"navigate",tab:nv[0]}]);
  }

  const per=parsePeriod(t0);

  /* bisa beli? */
  if(hasM&&/\b(bisa|boleh|cukup|mampu|aman|can i|afford|should i|worth|layak)\b/.test(t0)&&/\b(beli|ambil|bayar|cicil|buy|afford|get|pesan|order)\b|\?/.test(t0)){
    const nm=mkNote(mm.clean.replace(/\b(bisa|boleh|cukup|mampu|aman|apakah|kah|can|afford|should|worth|layak|pesan|order|ambil|cicil|buy|get)\b/g," "));const cat=detectCat(dp.rest,"expense",nm);return Q.afford(mm.list[0],cat,nm);
  }

  /* goal baru */
  if(/\b(buat|bikin|tambah|tambahkan|bikinin|set|create|new|add|mau punya|ingin punya)\b/.test(t0)&&/\b(goal|goals|target|tujuan|impian|wishlist)\b/.test(t0)&&!/\b(berapa|apa saja|lihat|progress)\b/.test(t0)||/\b(nabung|menabung|save up)\s+(buat|untuk|for)\b/.test(t0)&&hasM&&!findNamed(t0,goals,x=>x.name)){
    const f=parseFuture(dp.rest),m2=money(f.rest),name=mkNote(m2.clean.replace(/\b(goal|goals|target|tujuan|impian|wishlist|baru|bikin|buat|tambah|tambahkan|create|new|set|mau|ingin|punya|nabung|menabung|save|up|untuk|for|sebesar|senilai|dengan|nilai|seharga)\b/g," "));
    if(!m2.list.length)return R(T("Berapa target nominalnya? Misalnya: \u201cbuat goal "+(name?name.toLowerCase():"laptop")+" 10 juta sampai desember\u201d.","What\u2019s the target amount? For example: \u201ccreate goal "+(name?name.toLowerCase():"laptop")+" 10m by december\u201d."));
    if(!name){mem.pend={kind:"goalname",target:m2.list[0],deadline:f.deadline};return R(T("Target "+rp(m2.list[0])+", oke. Goal ini untuk apa namanya?","Target "+rp(m2.list[0])+", got it. What should I call this goal?"))}
    return R(T("Oke, goal baru siap dibuat"+(f.deadline?"":" (tanpa tenggat, bisa diatur nanti)")+".","Okay, new goal ready"+(f.deadline?"":" (no deadline, you can set one later)")+"."),[{type:"add_goal",name,target:m2.list[0],deadline:f.deadline}]);
  }

  /* setor ke goal */
  if(hasM&&/\b(setor|setorin|nabung|menabung|tabung|tabungin|deposit|masukin|masukkan|isi|isiin|tambah|tambahin|kasih|save|put|add|transfer)\b/.test(t0)&&(goals.length||/\b(goal|target)\b/.test(t0))&&!/\b(aset|asset)\b/.test(t0)&&(findNamed(t0,goals,x=>x.name)||/\b(goal|target|nabung|menabung|tabung|tabungin|setor|setorin|deposit)\b/.test(t0)&&!detectCat(t0,"expense",""))){
    if(!goals.length)return R(T("Belum ada goal untuk ditabung. Buat dulu, misalnya: \u201cbuat goal laptop 10 juta sampai desember\u201d.","No goal to save into yet. Create one first, e.g. \u201ccreate goal laptop 10m by december\u201d."));
    const g=findNamed(t0,goals,x=>x.name)||(goals.length===1?goals[0]:null);
    if(g)return R(T("Siap, setor "+rp(mm.list[0])+" ke goal "+g.name+". Setelah ini terkumpul "+rp(gSaved(g)+mm.list[0])+" ("+Math.min(100,Math.round((gSaved(g)+mm.list[0])/g.target*100))+"%).","Okay, deposit "+rp(mm.list[0])+" to "+g.name+". That brings it to "+rp(gSaved(g)+mm.list[0])+" ("+Math.min(100,Math.round((gSaved(g)+mm.list[0])/g.target*100))+"%)."),[{type:"add_deposit",goal:g.name,amount:mm.list[0]}]);
    mem.pend={kind:"goalpick",amount:mm.list[0]};
    return R(T("Mau disetor ke goal yang mana?\n","Which goal should it go to?\n")+goals.map(x=>"\u2022 "+x.name).join("\n"));
  }

  /* budget */
  if(/\b(budget|anggaran|batas|limit)\b/.test(t0)){
    const cat=detectCat(t0,"expense","");
    if(hasM&&/\b(set|atur|buat|bikin|tambah|tambahkan|pasang|ubah|ganti|naikin|turunin|naikkan|turunkan|batasi|jadi|menjadi|create|add|change|make)\b|^budget\b/.test(t0)&&!isQ){
      if(!cat){mem.pend={kind:"budgetcat",limit:mm.list[0]};return R(T("Budget "+rp(mm.list[0])+" untuk kategori apa? ("+CATS.expense.map(x=>x[0]).join(", ")+")","A "+rp(mm.list[0])+" budget for which category? ("+CATS.expense.map(x=>x[0]).join(", ")+")"))}
      return R(T("Oke, budget "+cat+" "+rp(mm.list[0])+" per bulan.","Okay, "+cat+" budget "+rp(mm.list[0])+" a month."),[{type:"add_budget",category:cat,limit:mm.list[0]}]);
    }
    return Q.budget(cat);
  }

  /* aset: perbarui / tambah */
  if(hasM&&/\b(aset|asset|saldo|nilai|rekening|tabungan|emas|saham|reksadana|dompet|crypto|kripto|deposito|properti|rumah|motor|mobil|gopay|ovo|dana|bca|bri|bni|mandiri|jago|seabank)\b/.test(t0)&&/\b(update|ubah|ganti|perbarui|set|jadi|menjadi|sekarang|now|to|tambah|tambahkan|catat|punya|add|new|baru|buat|bikin)\b/.test(t0)&&!isQ&&!EXPV.test(t0)){
    const ex=findNamed(t0,assets,x=>x.name);
    if(ex)return R(T("Oke, nilai "+ex.name+" dari "+rp(ex.value)+" jadi "+rp(mm.list[0])+".","Okay, "+ex.name+" goes from "+rp(ex.value)+" to "+rp(mm.list[0])+"."),[{type:"update_asset",name:ex.name,value:mm.list[0]}]);
    const AR=[["Emas",/\b(emas|antam|gold|logam mulia)\b/],["Investasi",/\b(saham|reksa ?dana|crypto|kripto|bitcoin|btc|obligasi|sbn|invest|bibit|bareksa|stockbit|ajaib)\b/],["Properti",/\b(rumah|tanah|properti|apartemen|ruko|kost|house|land)\b/],["Kendaraan",/\b(motor|mobil|kendaraan|sepeda|vehicle|car|bike)\b/],["Dompet",/\b(gopay|ovo|dana|shopeepay|linkaja|e-?wallet|dompet|wallet|cash|tunai)\b/],["Bank",/\b(bank|bca|bri|bni|mandiri|cimb|btn|jago|seabank|rekening|tabungan|deposito|bsi|permata|ocbc|savings)\b/]];
    const ty=(AR.find(x=>x[1].test(t0))||["Lainnya"])[0];
    if(/\b(aset|asset|rekening|tabungan|emas|saham|reksadana|dompet|crypto|kripto|deposito|properti|rumah|motor|mobil|gopay|ovo|dana|bca|bri|bni|mandiri|jago|seabank)\b/.test(t0)){
      const nm=mkNote(mm.clean.replace(/\b(aset|asset|baru|tambah|tambahkan|catat|punya|add|new|buat|bikin|di|saldo|nilai|sebesar|senilai|sekarang|jadi|menjadi|set|update|ubah|ganti)\b/g," "))||ty;
      return R(T("Oke, aset baru "+nm+" ("+ty+") senilai "+rp(mm.list[0])+".","Okay, new asset "+nm+" ("+ty+") worth "+rp(mm.list[0])+"."),[{type:"add_asset",name:nm,asset_type:ty,value:mm.list[0]}]);
    }
  }

  /* pertanyaan */
  const cat=detectCat(t0,"expense",""),icat=detectCat(t0,"income","");
  const q=(f,...a)=>f(...a);
  const P=per||P0();
  if(!hasM||isQ){
    if(/\b(saran|tips?|hemat|irit|rekomendasi|insight|analisa|analisis|evaluasi|sehat|kondisi keuangan|financial health|advice|improve|nabung gimana|cara nabung|how (can|do) i save|save more)\b/.test(t0))return Q.advice();
    if(/\b(ringkasan|rangkuman|rekap|gambaran|overview|summary|keuangan|kondisi|status keuangan|laporan singkat|my finances)\b/.test(t0)&&!NAVV.test(t0))return Q.overview();
    if(/\b(prediksi|proyeksi|forecast|estimasi|perkiraan|akhir bulan|end of (the )?month|akan habis|cukup sampai|projected)\b/.test(t0))return Q.forecast();
    if(/\b(dibanding|dibandingkan|vs|versus|compare|banding|lebih (boros|hemat|banyak|sedikit|besar|kecil)|selisih)\b|\b(naik|turun)\b.*\b(bulan|dibanding)\b/.test(t0))return Q.compare(/\b(bulan ini|this month)\b/.test(t0)?P0():per&&per.kind==="month"?per:P0());
    if(/\b(rata rata|rata-rata|rata2|average|per hari|harian|daily|avg)\b/.test(t0))return Q.avg(P);
    if(/\b(transaksi|pengeluaran|expense|spending)\b.*\b(terbesar|paling mahal|paling besar|biggest|largest|most expensive)\b|\b(terbesar|paling mahal|biggest|largest|most expensive)\b.*\b(transaksi|pengeluaran|expense|purchase|beli)\b/.test(t0)&&!/\bkategori|category\b/.test(t0))return Q.biggest(P);
    if(/\b(transaksi terakhir|riwayat|histori|history|last transactions?|recent|latest|terakhir kali|apa saja yang|catatan terakhir)\b/.test(t0)&&!/\bkapan|when\b/.test(t0)){const k=(t0.match(/\b(\d{1,2})\s*(transaksi|terakhir|last)\b/)||[])[1];return Q.last(k?+k:5)}
    if(/\b(boros|terbanyak|paling banyak|paling sering|terbesar|biggest|most|top|dimana|kemana|habis dimana|where)\b/.test(t0)&&(/\b(kategori|category|boros|dimana|kemana|where|paling|top|terbesar|biggest|most|buat apa|untuk apa)\b/.test(t0))&&!cat)return Q.top(P);
    if(/\b(nabung berapa|bisa nabung|surplus|sisa uang|sisa bersih|saved|how much (did i |have i )?save|kantong)\b/.test(t0))return Q.bal(P);
    if(/\b(goal|goals|target|tujuan|impian|tabungan)\b/.test(t0)&&/\b(progress|progres|sampai mana|berapa|kapan|tercapai|sisa|kurang|status|bagaimana|when|how|lihat|cek)\b/.test(t0)){const g=findNamed(t0,goals,x=>x.name);if(g||goals.length>=0)return Q.goals(g)}
    if(/\b(aset|asset|kekayaan|net ?worth|harta|portofolio|investasi|kekayaanku)\b/.test(t0))return Q.assets();
    if(goals.length&&/\b(kapan|when|progress|progres|sampai mana|berapa|sisa|kurang)\b/.test(t0)){const g=findNamed(t0,goals,x=>x.name);if(g)return Q.goals(g)}
    if(/\b(saldo|sisa|tinggal|balance|uangku|uang saya|kantongku|left)\b/.test(t0)&&!cat)return Q.bal(P);
    if(/\b(pemasukan|income|pendapatan|gaji|earn|earned|dapat berapa|masuk berapa|penghasilan)\b/.test(t0))return Q.income(P);
    if(/\b(berapa kali|how many times|jumlah transaksi|how many transactions)\b/.test(t0)){const a=agg(P.from,P.to);return R(T("Ada "+a.L.length+" transaksi "+pl(P)+".","There are "+a.L.length+" transactions "+pl(P)+"."))}
    /* pencarian catatan: "kapan terakhir beli kopi", "total jajan" */
    const stop=new Set(["berapa","total","pengeluaran","habis","buat","untuk","bulan","kapan","terakhir","kali","hari","minggu","tahun","ini","lalu","saya","aku","kamu","yang","dan","atau","di","ke","dari","sudah","udah","dengan","beli","bayar","how","much","did","spend","spent","last","time","when","what","the","for","on","my","this","month","week","year","today","kemarin","pengeluaranku","jadi","tidak","apa","ada","itu","ngopi","semua","sejauh","kategori"]);
    const cand=words(t0).filter(w=>w.length>=3&&!stop.has(w)&&!/^\d+$/.test(w)&&!MON[w]).sort((a,b)=>b.length-a.length);
    const GEN=/^(makan|makanan|minum|belanja|jajan|transport|transportasi|tagihan|hiburan|kesehatan|lainnya|food|shopping|health|bills|entertainment)$/;
    const hit=cand.find(w=>!GEN.test(w)&&txs.some(x=>x.note&&x.note.toLowerCase().includes(w)));
    if(hit&&(/\b(kapan|when|terakhir|last time)\b/.test(t0))){
      const L=txs.filter(x=>x.note&&x.note.toLowerCase().includes(hit)).sort((x,y)=>y.date.localeCompare(x.date));
      return R(T("Terakhir \u201c"+hit+"\u201d: "+gDate(L[0].date)+", "+rp(L[0].amount)+". Totalnya ada "+L.length+" transaksi.","Last \u201c"+hit+"\u201d: "+gDate(L[0].date)+", "+rp(L[0].amount)+". "+L.length+" transactions in total."));
    }
    if(hit&&/\b(berapa|total|habis|spent|spend|how much|pengeluaran|jajan|buat|untuk|on)\b/.test(t0)){
      const a=agg(P.from,P.to),L=a.L.filter(x=>x.note&&x.note.toLowerCase().includes(hit)),s=L.reduce((z,x)=>z+x.amount,0);
      mem.last={k:"spend",p:P};
      return R(L.length?T("\u201c"+cap(hit)+"\u201d "+pl(P)+": "+rp(s)+" dari "+L.length+" transaksi.","\u201c"+cap(hit)+"\u201d "+pl(P)+": "+rp(s)+" across "+L.length+" transactions."):T("Belum ada catatan \u201c"+hit+"\u201d "+pl(P)+".","No \u201c"+hit+"\u201d notes "+pl(P)+"."));
    }
    if(/\b(pengeluaran|keluar|habis|spent|spend|spending|expense|jajan|boros|belanja)\b|\bberapa\b.*\b(buat|untuk|beli|bayar|on|for)\b/.test(t0)||cat&&isQ)return Q.spend(P,cat);
    if(icat&&isQ)return Q.income(P);
    if(/\bbudget\b/.test(t0))return Q.budget(cat);
  }

  /* catat transaksi */
  if(hasM&&!(isQ&&!/\b(catat|catetin|tambah|log|record|add)\b/.test(t0))){
    const acts=txActions(c);
    if(acts.length){
      if(acts.length===1&&acts[0].category==="Lainnya"&&!acts[0].note&&acts[0].tx_type==="expense"&&!EXPV.test(t0)){
        mem.pend={kind:"what",amount:acts[0].amount,date:c.date};
        return R(T(rp(acts[0].amount)+" itu untuk apa? Pemasukan atau pengeluaran?",rp(acts[0].amount)+" for what? Income or expense?"));
      }
      return R(txReply(acts,c),acts);
    }
  }
  /* kata kerja catat tanpa nominal */
  const cm=t0.match(/^(catat|catetin|catet|tambah|tambahin|tambahkan|bayar|bayarin|beli|beliin|habis|add|log|record|spent|bought|paid)\b\s*(.*)$/);
  if(cm&&!isQ){
    const note=mkNote(cm[2].replace(/\bpengeluaran|pemasukan\b/g," "));
    if(note){
      const inc=isIncome(t0),type=inc?"income":"expense";
      mem.pend={kind:"amount",type,cat:detectCat(t0,type,note)||"Lainnya",note,date:c.date};
      return R(T("Oke, \u201c"+note+"\u201d. Berapa nominalnya?","Okay, \u201c"+note+"\u201d. How much was it?"));
    }
  }

  /* tindak lanjut singkat: "kalau bulan lalu?", "yang makanan?" */
  if(mem.last&&n<=6&&(per||cat||icat)){
    const k=mem.last.k,p=per||mem.last.p;
    if(k==="spend")return Q.spend(p,cat||(per?mem.last.cat:null));
    if(k==="income")return Q.income(p);
    if(k==="bal")return Q.bal(p);
    if(k==="top")return Q.top(p);
    if(k==="avg")return Q.avg(p);
    if(k==="biggest")return Q.biggest(p);
    if(k==="compare")return Q.compare(p);
    if(k==="overview")return Q.overview();
    if(cat)return Q.spend(p,cat);
  }
  if(cat&&n<=3)return Q.spend(P,cat);

  /* tidak paham */
  const ex=[T("catat makan siang 35 ribu","log lunch 35k"),T("boros di mana bulan ini?","where do I overspend this month?"),T("bisa beli hp 3 juta?","can I afford a 3m phone?"),T("setor 200rb ke goal","deposit 200k to a goal"),T("saldoku sisa berapa?","what\u2019s my balance?")];
  const sh=ex.sort(()=>Math.random()-.5).slice(0,3).map(x=>"\u201c"+x+"\u201d").join(", ");
  return R(pick([T("Hmm, aku belum nangkep maksudmu. Coba tulis seperti ","Hmm, I didn\u2019t catch that. Try something like "),T("Maaf, bagian itu belum kupahami. Contohnya ","Sorry, I didn\u2019t get that one. For example ")])+sh+T(". Ketik \u201cbantuan\u201d untuk daftar lengkap.",". Type \u201chelp\u201d for the full list."));
}

/* ---------- pasang ---------- */
window.stLocal=function(text){try{return brain(text)}catch(e){console.error(e);return R(T("Ups, ada yang error di otak lokalku. Coba kalimat lain ya.","Oops, my local brain hit an error. Try rephrasing."))}};
window.STARC_BRAIN={ask:text=>window.stLocal(text),reset(){mem.pend=null;mem.last=null}};
window.stSub=function(){
  const e=document.getElementById("stsub");if(!e)return;
  e.textContent=stSm?T("Ditenagai Claude \u00b7 otak lokal siaga","Powered by Claude \u00b7 local brain on standby"):stSmTried?T("Otak lokal \u00b7 jalan di perangkatmu","Local brain \u00b7 runs on your device"):"\u2026";
};
const POOL=[["Catat makan siang 35 ribu","Log lunch 35k"],["Boros di mana bulan ini?","Where do I overspend?"],["Saldoku sisa berapa?","What\u2019s my balance?"],["Bulan ini vs bulan lalu","This month vs last month"],["Ada saran hemat?","Any tips to save?"],["Prediksi akhir bulan","Month-end forecast"],["Cek budget","Check budgets"],["Progres goal","Goal progress"],["Bisa beli hp 3 juta?","Can I afford a 3m phone?"],["Transaksi terakhir","Latest transactions"],["Total aset","Total assets"],["Rata-rata per hari","Daily average"]];
window.stChips=function(){
  const L=POOL.map(x=>en()?x[1]:x[0]),first=L[0],rest=L.slice(1).sort(()=>Math.random()-.5).slice(0,3);
  $("stchips").innerHTML=[first,...rest].map(x=>`<button>${esc(x)}</button>`).join("");
  $("sti").placeholder=T("Tanya atau beri perintah ke STARC\u2026","Ask or tell STARC\u2026");
};
})();
